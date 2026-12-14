# Arcadia Station | Engineering notes

This is a proposed 2070 settlement for 100 residents. NASA measurements and demonstrations inform the design. The site, capacity, schedules and operating targets are assumptions. None establish that an integrated settlement will work.

## Site and protection

[NASA’s Mars fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) gives surface gravity near 3.73 m/s², a mean-radius pressure of about 0.636 kPa, air dominated by CO₂ and an average atmospheric temperature near −59 °C. Local conditions vary. Loose dust, cold seals, poor convective cooling and the pressure differential shape the design.

[NASA’s SWIM overview](https://www.nasa.gov/centers-and-facilities/jpl/where-should-future-astronauts-land-on-mars-follow-the-water/) identifies Arcadia Planitia as a promising midlatitude ice region. A robot campaign would core candidate sites and measure ice concentration, contaminants, bearing strength and seasonal losses before committing the crew. Coordinates at 40° N, 195° E are a narrative anchor. The landforms are invented and vertical relief is exaggerated.

Six partly buried pressure vaults connect to a utility spine. Imported pressure shells carry structural loads. Excavated soil provides mass above sleeping areas, with a water-lined emergency refuge envisaged deeper inside. [Curiosity’s RAD observations](https://science.nasa.gov/resource/radiation-exposure-comparisons-with-mars-trip-calculation/) motivate shielding. Required thickness, radiation dose, foundation stability, airlock losses, fire safety, heat rejection and crew health under partial gravity still need analysis.

## A day for 100 residents

Each day here means 24 Earth hours. A Martian sol is longer. The film uses separate first-order balances. The playable shift integrates a simplified subset, described below.

| Item | Illustrative sizing | Implication |
| --- | --- | --- |
| Breathing gas | 100 × 0.84 kg O₂/day = 84 kg/day | Running a 4 kg/h plant continuously gives 96 kg/day. Planned headroom of 12 kg/day vanishes at 87.5% uptime, even before leakage. |
| Crew water | 10 L/person/day × 100 × (1 − 0.95) | 50 L/day replacement after recovery. At 90% recovery this doubles. Farm, startup and industrial water are additional. |
| Crops | 1,250 m² / (100 × 50 m²) | One quarter of a rough full-diet area benchmark. Grow greens and some fruit locally, import staples, oils and emergency rations. Area fraction does not establish a calorie fraction. |
| Continuous electrical load | 200 kW crops + 160 kW air and water + 120 kW habitation + 120 kW operations | 600 kW average or 14.4 MWh/day. The allocation does not resolve peaks, maintenance campaigns or thermal demands. |
| Supply | 500 kW net firm fission + 150 kW average solar | 650 kW average or 15.6 MWh/day. This leaves 1.2 MWh/day before unallocated losses. The generator is assumed remote from housing. |
| Storage | 2 MWh usable | 3.3 h at full load without generation or 20 h covering a 100 kW gap with no solar. Prolonged storms require shutting down nonessential loads and drawing on food stores. |

- [NASA life-support presentation, nominal crew inputs](https://ntrs.nasa.gov/citations/20210013975) informs breathing demand. [MOXIE](https://science.nasa.gov/resource/the-sound-of-moxie-at-work-on-mars/) demonstrated up to 12 g/h. The proposed plant would need about 333 times that rate plus continuous operation. Air intake, compression, solid oxide electrolysis, purification and storage need redundancy. CO exhaust must be segregated. Habitat air has a separate CO₂ removal loop.
- Assume 101 kPa and 21 °C indoors with 21% O₂ and a nitrogen balance. Imported buffer gas, humidity control, fire isolation, oxygen reserves and leak checks are essential. Each branch needs pressure doors, independent sensing and bypass capacity.
- [NASA’s ISS water-recovery milestone](https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/) reports a 98% demonstration. The 95% assumed here includes crew wastewater and condensate. Heat drilled ice in a sealed unit, remove particles and salts, disinfect and monitor before mixing. Isolate brines, hazardous residues and failed batches.
- [NASA’s crop discussion](https://science.nasa.gov/science-research/biological-physical-sciences/sowing-the-seeds-of-future-space-travel/) suggests roughly 50 m²/person in soil. Applying it to stacked trays is speculative. Recover transpired water and test treated nutrients before reuse. Keep untreated waste separate from crops. The visible gallery represents one of roughly five equivalent grow areas at target capacity.
- [NASA fission surface power](https://www.nasa.gov/exploration-systems-development-mission-directorate/fission-surface-power/) describes a 40 kW class lunar project. The assumed station would require substantial scale-up, protected distribution, independent startup and heat rejection. At an assumed net 30 W/m² time average, solar needs about 5,000 m². The 35 visible racks depict the first roughly 1,260 m². Yield and dust cleaning need site data.

## Where the design can fail

Stock oxygen, food, filters, electronics and seals before departure. Keep spare pumps, independent scrubbers and emergency lighting on separate buses. Isolate any failed branch, transfer crew to a safe compartment and suspend expansion until reserves are restored. Add farm and power capacity before accepting new residents. Resupply remains necessary. No multi-year reliability, closed nutrient balance or population growth has been demonstrated.

## Gameplay approximations

- The existing cabin, oxygen demand, recovery and electrical design above anchor the game. The additional fault patterns, reserve sizes, sensor values and settings are invented for play. They are educational scenarios, with no real operating instructions or measured weather predictions.
- During active play, one real second advances the resource ledger by one minute. Menus pause it. Oxygen begins at 84 kg and water at 150 L. Production minus demand accumulates up to 96 kg and 180 L respectively, with excess curtailed. The purifier supplies 60 L per Earth day normally or 20 during the fault. Crew makeup demand stays at 50 L/day. Costs of replacing farm losses are outside this model.
- At normal output the oxygen processor uses 80 kW within the 160 kW life-support budget. During the fault it draws 40 kW and makes 2 kg/h. The training panel assumes a linear 20 kWh/kg up to the 4 kg/h rating. The controller requires positive production headroom above 3.5 kg/h. This is a scenario parameter, independent of the MOXIE demonstration.
- The solar contribution falls from 150 to 15 kW in First Landing or zero in Winter Watch. The storage balance integrates net kW over simulated hours between 0 and 2,000 kWh. Dispatch tests the worst projected solar output. Scheduled excavation, analysis and supplemental light can be deferred. Critical pumps and air handling are interlocked. Normal loads return as dust clears. A rejected command forfeits the safety bonus. It never cuts off a real cabin circuit.
- The stability percentage is a game score. It deducts points for active water, oxygen and crop faults, negative bus margin and low storage. It is neither a probability nor evidence of human survivability. Storage exhaustion calls for recovery. Emergency support replenishes supplies from an unmodeled reserve.
- Suit and vehicle percentages use separate game rates. A stationary EVA uses 0.12 oxygen percentage points and 0.09 battery points per second. Movement and dust add load. Kestrel has a separate cabin and uses 0.03 battery points per second plus 0.043 per metre while occupied. Stopping at the bay replenishes four points per second. Rover and suit charging are abstracted within operations. Airlock cycling is compressed into seconds, and transitions place the player on the far side of the sealed door.
- The driver's view uses terrain slope and a speed-limited steering model. There is no traction solver. Jump acceleration uses 3.73 m/s². Dust reduces range and power without imposing Earth-like gust forces. Synthesized footsteps, alerts and motor hum represent cues carried to the wearer or heard inside the vehicle.

## Visual conventions

The surveyor is a framing image before the film returns to pre-arrival construction. Six camera moves use short dissolves. Rising modules compress assembly into seconds. Covers disappear for section views. Moving bands represent flow direction, without predicting velocity. Shadows, sunlight, dust and spacing are art-directed. The parked lander marks a logistics area and does not imply permission to launch or land close to habitats. The film omits full-scale standoff distances, radiators, some storage and redundant trains. The schematic uses neither surveyed topography nor validated structural, atmospheric, fluid or orbital simulation.
