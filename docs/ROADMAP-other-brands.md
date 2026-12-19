# Roadmap: realistic parts for the other brands

Status: phase 0 pilot built, waiting for review (2026-12-18).

**Goal.** Parts from the other makers get what the Beckhoff AX drives have: a real
order number, a front drawn to scale, every real terminal as a wiring point,
and indicators that follow Simulate.

## Where we stand

| Group | Parts | State |
|---|---|---|
| Hand-picked parts, 20 makers | 327 | Mostly generic drawings; many entries name a product family, not a part you can order |
| Generic voltage sources | 11 | Teaching aids, not products. Leave as they are |
| EtherCAT directory entries | 862 | Name and product type only. No sizes or terminals to draw from |

Typical problems, seen on Siemens:

- The overload relays (3RU21, 3RB30) have two points, "1" and "2". The app's own
  description already names contacts 95/96 and 97/98.
- 3RT2015 has no auxiliary contact. The real 3RT2015-1BB41 has one (13/14).
- "SIRIUS 3RT" and "SIRIUS 3RT2 S00" are separate entries for the same family.

## Order of work

By type of part, not by maker: contactors from six makers share one drawing
kit and one simulation model. Each phase is finished and pushed by itself.

| Phase | What | Parts | Makers with the most parts |
|---|---|---|---|
| 0 | Groundwork (below) | – | – |
| 1 | Contactors, breakers, disconnects | 57 | Siemens, Eaton, Schneider |
| 2 | Relays, timers, overload, monitoring and safety relays | 73 | Siemens, Omron, Phoenix Contact, WAGO |
| 3 | Power supplies, electronic fuses, distribution terminals | 27 | WAGO, Phoenix Contact, Murrelektronik |
| 4 | Push-buttons, emergency stops, stack lights, limit switches | 54 | Siemens, Eaton, Schneider, Banner |
| 5 | Sensors, encoders, light curtains, scanners | 68 | SICK, Balluff, ifm, Leuze, Banner, Turck |
| 6 | Servo drives, motors, linear axes | 14 | Kollmorgen, Omron, Festo, Siemens, igus |
| 7 | Valve terminals, IP67 blocks, switches, WAGO 750 | 34 | WAGO, SMC, Festo, Murrelektronik |
| 8 | Directory entries (optional) | 862 | Only models you actually use |

Phases 1 to 7 cover all 327 parts.

## Phase 0: groundwork

1. **Order numbers.** Done for the three pilot parts. The rest are looked up at the
   start of each phase, not all at once; duplicate family entries are merged then.
2. **Shared drawing kit.** Started: `src/model/kit.js` has screw terminals, dials,
   name plates and labels in mm. Push-in terminals, toggles and lamps follow with
   the first part that needs them.
3. **Saved designs.** New terminals are added after the existing ones, so old
   wires stay attached. Replaced entries open as their real successor.
4. **Simulate.** Auxiliary contacts and overload trip/reset work. Timers come in
   phase 2.
5. **Pilot.** Built: Siemens 3RT2015/16/17-1BB41, 3RV2011 and 3RU2116
   (`src/model/switchgear.js`). Approved 2026-12-18.

## Status

- **Phase 1, Siemens: done 2026-12-18.** All Siemens contactors, starters,
  breakers and disconnects are drawn (`src/model/gear-siemens.js`,
  `gear-sirius-s00.js`). General duplicates were merged, and 3RW44 (phased out)
  became its successor 3RW55; old projects still open.
- **Phase 1, Eaton: done 2026-12-18.** 14 entries became 11 drawn parts
  (`src/model/gear-eaton.js`): three duplicates are now variants of DILM and
  FAZ. EMS became its successor EMS2.
- **Phase 1, Schneider: done 2026-12-18.** 9 drawn parts
  (`src/model/gear-schneider.js`). TeSys K is the DC-coil version LP1K.
- **Phase 1, the rest: done 2026-12-18.** AutomationDirect (4 parts from 5
  entries; the two Fuji contactors are one), Phoenix Contact (3), Omron (1)
  and WAGO (1), in `src/model/gear-more.js`. Omron has no 24 V DC coil in the
  24 A and 50 A sizes, so J7KN now offers 10, 22, 32 and 40 A.
- **Phase 1 is complete.** Phase 2 is next.
- **Known limits:** the 3RA24 star step is not simulated, and some terminals
  that sit on a part's ends are folded out; the catalogue page says which.

## Each part, step by step

1. Read size, ratings and terminals from the maker's product page or data sheet.
2. Measure the front view; draw it to scale without photos or logo artwork.
3. Add every terminal with its printed name and a plain description.
4. Connect it to Simulate.
5. Compare with the product picture, run the tests, take screenshots.
6. Mark on the part's catalogue page whatever could not be confirmed.

## Sources

- **Siemens:** checked. SiePortal shows the data, front-view drawing, dimension
  drawing and terminal diagram for 3RT2015-1BB41 without a login. Loading several
  products at once did not work on the first try, so collection may be one by one.
- **All other makers:** not checked yet. Some may offer only PDF data sheets,
  which need your OK before download.

## Risks

- New true sizes can make parts overlap in old designs.
- Where a maker publishes no front drawing, measurements come from pictures and
  are less exact.
- Some families may be discontinued. Those entries move to the successor.

## Decisions needed

1. **Order:** by type of part as above (recommended), or finish one maker at a time?
2. **Depth:** one common order number per family (recommended), or whole ranges as
   for Beckhoff? Whole ranges multiply the number of parts.
3. **Directory entries:** leave as they are (recommended), or name the models you use?
4. **PDF data sheets:** may they be downloaded from the makers' own sites?
