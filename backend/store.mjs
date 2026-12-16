import {randomUUID} from 'node:crypto'

const schema=`
CREATE TABLE IF NOT EXISTS mars_crew (
  id uuid PRIMARY KEY,
  name varchar(80) NOT NULL,
  email varchar(254) NOT NULL,
  country char(2) NOT NULL,
  token_hash char(64) UNIQUE NOT NULL,
  registered_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days'
);
CREATE TABLE IF NOT EXISTS mars_plays (
  id uuid PRIMARY KEY,
  crew_id uuid NOT NULL REFERENCES mars_crew(id) ON DELETE CASCADE,
  entered_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  seconds integer NOT NULL DEFAULT 0,
  missions smallint NOT NULL DEFAULT 0,
  xp smallint NOT NULL DEFAULT 0,
  rating smallint CHECK (rating BETWEEN 1 AND 5),
  comment varchar(1500),
  feedback_at timestamptz
);
CREATE INDEX IF NOT EXISTS mars_plays_crew ON mars_plays(crew_id);
CREATE INDEX IF NOT EXISTS mars_plays_time ON mars_plays(entered_at DESC);
CREATE TABLE IF NOT EXISTS mars_daily (
  day date PRIMARY KEY, opens integer NOT NULL DEFAULT 0, sent boolean NOT NULL DEFAULT false
);
`

export function poolOptions(connectionString){
  const url=new URL(connectionString)
  const params=url.searchParams
  // pg uses the last value when a URL parameter is repeated.
  const host=params.getAll('host').at(-1)||url.hostname
  const mode=params.getAll('sslmode').at(-1)
  if(process.env.NODE_ENV==='production'&&!['localhost','127.0.0.1'].includes(host)
    &&!['require','verify-full'].includes(mode)){
    console.error('Remote production PostgreSQL requires sslmode=require or sslmode=verify-full in DATABASE_URL.')
    throw Error('Missing PostgreSQL TLS configuration')
  }
  // Preserve pg 8's certificate and hostname verification without the sslmode alias warning.
  if(mode==='require')params.set('sslmode','verify-full')
  const enableChannelBinding=['require','prefer'].includes(params.get('channel_binding'))
  params.delete('channel_binding')
  return {connectionString:url.href,enableChannelBinding,max:5,idleTimeoutMillis:10000,
    connectionTimeoutMillis:15000,query_timeout:10000}
}

export async function database(memory=false){
  let db
  if(memory){
    const {PGlite}=await import('@electric-sql/pglite')
    db=new PGlite()
    await db.exec(schema)
  }else{
    if(!process.env.DATABASE_URL)throw Error('Missing DATABASE_URL')
    const {Pool}=await import('pg')
    db=new Pool(poolOptions(process.env.DATABASE_URL))
    db.on('error',()=>console.error('PostgreSQL connection interrupted'))
    try{
      // Independent, idempotent DDL needs no session state across transactions.
      for(const sql of schema.split(';'))if(sql.trim())await db.query(sql)
    }catch(error){
      await db.end()
      throw error
    }
  }
  return store(db)
}

export function store(db){
  const rows=async(sql,args=[])=>(await db.query(sql,args)).rows
  const one=async(sql,args)=>(await rows(sql,args))[0]
  return {
    ready:()=>one('SELECT 1'),
    async deleteByEmail(email){
      const result=await db.query('DELETE FROM mars_crew WHERE email=$1',[email.trim().toLowerCase()])
      return result.rowCount??result.affectedRows
    },
    open:()=>rows(`INSERT INTO mars_daily(day,opens) VALUES ((now() AT TIME ZONE 'Asia/Kolkata')::date,1)
      ON CONFLICT(day) DO UPDATE SET opens=mars_daily.opens+1`),
    async enter(hash,profile){
      const id=randomUUID()
      // One atomic write. An unverified email must never unlock an earlier profile.
      if(profile){
        await rows(`WITH added AS (
          INSERT INTO mars_crew(id,name,email,country,token_hash) VALUES ($1,$2,$3,$4,$5) RETURNING id
        ) INSERT INTO mars_plays(id,crew_id) SELECT $6,id FROM added`,
        [randomUUID(),profile.name,profile.email,profile.country,hash,id])
        return id
      }
      const play=await one(`INSERT INTO mars_plays(id,crew_id) SELECT $1,id FROM mars_crew
        WHERE token_hash=$2 AND expires_at>now() RETURNING id`,[id,hash])
      return play?.id
    },
    forget:hash=>rows('UPDATE mars_crew SET expires_at=now() WHERE token_hash=$1',[hash]),
    progress:(hash,id,{seconds,missions,xp})=>one(`UPDATE mars_plays AS p
      SET seconds=greatest(seconds,$3), missions=greatest(missions,$4), xp=greatest(xp,$5),
      started_at=coalesce(started_at,now()) FROM mars_crew AS c
      WHERE p.id=$1 AND p.crew_id=c.id AND c.token_hash=$2 AND c.expires_at>now() RETURNING p.id`,
    [id,hash,seconds,missions,xp]),
    feedback:(hash,id,rating,comment)=>one(`UPDATE mars_plays AS p
      SET rating=$3,comment=$4,feedback_at=now() FROM mars_crew AS c
      WHERE p.id=$1 AND p.crew_id=c.id AND c.token_hash=$2 AND c.expires_at>now() RETURNING p.id`,
    [id,hash,rating,comment]),
    async summary(day=null){
      const from=day?new Date(day+'T00:00:00+05:30'):new Date(0)
      const until=day?new Date(+from+86400000):new Date('9999-01-01')
      const stats=await one(`SELECT
        (SELECT coalesce(sum(opens),0)::int FROM mars_daily WHERE $3::date IS NULL OR day=$3) AS opens,
        (SELECT count(DISTINCT email)::int FROM mars_crew WHERE registered_at >= $1 AND registered_at < $2) AS registrations,
        (SELECT count(*)::int FROM mars_plays WHERE feedback_at >= $1 AND feedback_at < $2) AS responses,
        (SELECT count(*)::int FROM (
          SELECT email FROM mars_plays JOIN mars_crew ON crew_id=mars_crew.id
          WHERE started_at<$2 GROUP BY email HAVING count(*)>1 AND max(started_at)>=$1
        ) repeats) AS returning_players,
        count(*)::int AS plays, count(DISTINCT email)::int AS players,
        count(DISTINCT nullif(country,'--'))::int AS countries,
        count(*) FILTER(WHERE missions=6)::int AS completed,
        coalesce(round(avg(seconds)),0)::int AS average_seconds,
        round(avg(rating),1)::float AS rating
        FROM mars_plays p JOIN mars_crew c ON p.crew_id=c.id
        WHERE started_at >= $1 AND started_at < $2`,[from,until,day])
      return stats
    },
    list:(offset,feedbackOnly)=>rows(`SELECT c.name,c.email,c.country,p.entered_at,p.started_at,
      p.seconds,p.xp,p.missions,p.rating,p.comment,p.feedback_at
      FROM mars_plays p JOIN mars_crew c ON p.crew_id=c.id
      WHERE NOT $2::boolean OR p.feedback_at IS NOT NULL
      ORDER BY p.entered_at DESC,p.id LIMIT 51 OFFSET $1`,[offset,feedbackOnly]),
    sent:async day=>(await one('SELECT sent FROM mars_daily WHERE day=$1',[day]))?.sent,
    markSent:day=>rows(`INSERT INTO mars_daily(day,sent) VALUES ($1,true)
      ON CONFLICT(day) DO UPDATE SET sent=true`,[day]),
    async purge(){
      await rows("DELETE FROM mars_crew WHERE registered_at < now()-interval '180 days'")
      await rows("DELETE FROM mars_daily WHERE day < current_date-180")
    }
  }
}
