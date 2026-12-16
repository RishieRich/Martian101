// ISO 3166-1 alpha-2. Region names come from the browser, without geolocation.
export const countries = `
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ
BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ
DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY
HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY
MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ
NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY
QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ
TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ
VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.trim().split(/\s+/)

export const profileURL='https://www.linkedin.com/in/rishikesh-pote-82162b126/'
export function validEmail(value){
  const email=typeof value==='string'?value.trim().toLowerCase():''
  return email.length<=254&&/^[^\s@<>\p{Cc}]+@[^\s@<>.\p{Cc}]+(?:\.[^\s@<>.\p{Cc}]+)+$/u.test(email)?email:null
}
export function registration(data){
  const name=typeof data.name==='string'?data.name.trim().replace(/\s+/gu,' '):''
  const email=validEmail(data.email)
  const country=data.country
  if(!/\p{L}/u.test(name)||name.length>80||/[<>\p{Cc}]/u.test(name))return {error:'Enter your name (up to 80 characters).'}
  if(!email)return {error:'Enter a valid email address.'}
  if(country!=='--'&&!countries.includes(country))return {error:'Choose a country or select Prefer not to say.'}
  return {name,email,country}
}
