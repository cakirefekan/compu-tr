---
title: Site coverage and floor area ratio
slug: coverage-and-floor-area-ratio
summary: The two ratios that decide how much building a plot can take, and the height limit.
---
Buying a plot does not mean you can build as large a building on it as you like. A zoning plan sets several limits for each plot. The two most important are ratios: how much of the plot the building may cover, and how much floor area it may have in all.

## Site coverage

**Site coverage** (the coverage ratio) is the ratio of the area the building stands on, its footprint, to the plot's area. On a 500 m² plot with a site coverage of 0.30, the footprint can be at most 150 m². Site coverage decides how much of the plot stays open: garden, light, air.

## Floor area ratio

The **floor area ratio** (FAR) is the ratio of all the storeys' area together to the plot's area. On the same plot with a FAR of 1.20, the total floor area can be at most 600 m². With a site coverage of 0.30, that comes to four storeys of 150 m². The floor area ratio decides how densely a plot is used.

Which areas count towards the floor area (a basement car park, a shelter, some balconies) is set by each place's regulation, so the sum is always done by the regulation in force.

## Setbacks and height

A building cannot come up to the edge of its plot: front, side and rear **setbacks** narrow the area it can stand on. A **maximum height** says how high it can rise. A building's shape often comes out where these four limits meet: site coverage sets the footprint, the setbacks where it goes, the floor area ratio and the height the number of storeys.

## In the model

3d.compu.tr was made in Turkey, and its zoning panel uses the Turkish names next to the English ones: **TAKS** (taban alanı katsayısı) is the site coverage, **KAKS** (kat alanı katsayısı, also called *emsal*) the floor area ratio, and **Hmax** the maximum height.

When you draw a **Plot** and enter its setbacks and these limits, the panel works them out at every change of the design and says what goes over. The checks on lesson pages use the same sums, under the Turkish names: `taks() <= parsel` for site coverage, `kaks() <= parsel` for the floor area ratio.
