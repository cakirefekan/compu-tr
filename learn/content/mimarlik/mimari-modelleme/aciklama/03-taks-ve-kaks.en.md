---
title: TAKS and KAKS
slug: taks-and-kaks
summary: The two ratios that decide how much building a plot can take, and the building height.
---
Buying a plot does not mean you can build as large a building on it as you like. The zoning plan sets several limits for each plot. In Turkey the most important are two ratios; most countries have the same ideas under other names (site coverage, floor area ratio).

## TAKS: the coverage ratio

TAKS (taban alanı katsayısı) is the ratio of the area the building stands on (its footprint) to the plot's area. On a 500 m² plot with a TAKS of 0.30, the footprint can be at most 150 m². TAKS decides how much of the plot stays open: garden, light, air.

## KAKS: the floor area ratio

KAKS (kat alanı katsayısı) is the ratio of all the storeys' area together to the plot's area; in everyday Turkish it is called **emsal**. On the same plot with a KAKS of 1.20, the total floor area can be at most 600 m². With a TAKS of 0.30, that comes to four storeys of 150 m². KAKS decides how densely a plot is used.

Which areas do not count towards KAKS (parking in a basement, a shelter, some balconies) is defined separately in the regulation; so the sum is always done by the regulation in force.

## Setbacks and height

A building cannot come up to the edge of its plot: front, side and rear **setbacks** narrow the area it can stand on. **Hmax** says how high the building can rise at most. A building's shape often comes out where these four limits meet: TAKS sets the footprint, the setbacks where it goes, KAKS and Hmax the number of storeys.

## In the model

In 3d.compu.tr, when you draw a **Plot** and enter its setbacks and its TAKS, KAKS and Hmax limits, the panel works them out at every change of the design and says what goes over. The checks on lesson pages use the same sums: `taks() <= parsel`, `kaks() <= parsel`.
