# Evidence register and recovery guide

The acquisition run retained 146 inputs totalling 1,727,124,788 bytes locally. [files.json](../data/manifests/files.json) maps each raw filename to source, byte count and SHA-256. [urls.txt](../data/manifests/urls.txt) uses one-based line numbers. Only research inputs are hashed in the manifest, not every catalog page. Never put access tokens into either file. HTML catalogs and availability are not data validation.

## Water levels

[State telemetry](https://nwdp.nwic.gov.in/en/dataset/river-water-level-telemetry-hourly-maharashtra-surface-water-department) file 3 and [CWC telemetry](https://nwdp.nwic.gov.in/en/dataset/river-water-level-telemetry-hourly-central-water-commission-cwc) files 18–20 were downloaded from NWDP. The [inventory](../data/manifests/stations.csv) groups station, agency, district, river, basin, coordinates, gauge zero and MSL. Counts are metadata combinations, not proof of independent physical instruments. No separate durable station ID or row quality flag was supplied. Preserve original 23-column CSV headers, acquisition strings in DD-MM-YYYY HH:MM and final hourly level in metres. Do not concatenate periods or convert gauge datums implicitly.

| File and nominal period | Rows | Station groups |
|---|---:|---:|
| Maharashtra SW 2021–25 | 2,718,626 | 105 |
| CWC 1961–90 | 96 | 41 |
| CWC 1991–2020 | 455,239 | 73 |
| CWC 2021–25 | 1,055,737 | 66 |

Gangapur Dam is in Nashik district on the Godavari at 20.05 N, 73.67972222 E. The district plan links this reservoir system to Nashik. It is outside the small city map. CWC Nasik is closer, but the earlier 1,454 records span Oct 2019–Jan 2020 with reported zero gauge 0. The later 7,582 records span Jul 2024–Dec 2025, report 552.61 and include spikes as high as 1,518.377 m and missing months. No continuous equivalent series was established. Other basin stations include suspect district coordinates and different tributaries. No upstream, release or travel-time assumptions were used. Verify NWDP redistribution terms independently before public distribution.

## Rain and weather

The supplied www.imdpune.gov.in catalog returned CONNECT 403. The official [non-www host](https://imdpune.gov.in/cmpg/Griddata/Rainfall_25_NetCDF.html) initially returned CONNECT 502, then HTTP 200. The site's RF25.php form returned daily NetCDF files for 2022–2025 including the extra year available in the form. Each contains TIME, LATITUDE, LONGITUDE and RAINFALL in mm with missing value −999. Names are YYYY.nc. Retain the original time units. Credit India Meteorological Department, Climate Research and Services, Pune and Pai et al. (2014). The [IMD/RAINFALL terms](https://developers.google.com/earth-engine/datasets/catalog/IMD_RAINFALL) require permission for commercial reproduction. The raw grids are excluded. Confirm reuse rights for your intended distribution.

[Open-Meteo historical weather](https://open-meteo.com/en/docs/historical-weather-api), Copernicus ERA5-Land and ERA5, 2022–25, UTC. Numbers 28–31 supplied soil moisture and soil temperature. All requested rain, pressure, humidity and wind values were null in that ERA5-Land response. Files 37–40 query ERA5 separately. The app uses 31 and 40 for retrospective soil moisture and trailing precipitation through 06:00 UTC. These gridded estimates never train the gauge regressor. Credit Open-Meteo under CC BY 4.0 and review the underlying Copernicus terms. File 17 was a preliminary query. A bare endpoint without arguments returned HTTP 400.

## Local context

[Nashik DDMP 2024–25](https://cdn.s3waas.gov.in/s3b3967a0e938dc2a6340e258630febd5a/uploads/2025/01/2025011623.pdf), file 10, 49 pages. Search the tables “Identification of flood prone areas” and “The flood level can be assessed” using pdftotext -layout. Selected transcription follows.

- Gangapur on Godavari lists 5,630 m.c.ft. Left bank includes Jalalpur, Nashik, Nandur, Manur, Panchale, Odha and Lakhalgaon. Right bank includes Govardhan, Gangapur, Anandvalli, Nashik, Dasak Panchak and Eklahare. Niphad entries include Chanduri, Saykheda and Chatori.
- Darna lists 7,149 m.c.ft and includes Bhagur, Sansari, Belatgavan, Chehedi, Sakur, Shenit and Palse. Other listed structures include Mukane, Kadwa, Waghad, Karanjwan and Punegaon. The storage column cannot be used as a discharge or stage.
- A separate table printed with units “Cuses” associates the Gautami/Godavari, Kashyapi, Gangapur and Alandi group with 20,000 for Nashik city. Darna and Kadva groups each list 35,000. Combined 90,000 at Nandur Madhmeshwar is associated with backwater effects. These historical planning figures require authority confirmation of units, location and current applicability. They drive no automated alert or route.
- The district inventory lists 154 dispensaries, 75 rural hospitals, 112 primary health centres, one civil hospital and 41 police stations. These are historical district totals, not current dispatch resources. No village coordinates were guessed. Map points are unverified OSM features, never official shelters.

## Satellite and population

[Sen1Floods11](https://github.com/cloudtostreet/Sen1Floods11), Bonafilia, Tellman, Anderson and Issenberg (CVPR Workshops 2020). Files 21–23 are provided splits. The experiment regroups a subset of file 21 by event. File 36 identifies dates. For chip i from 0 to 35, use 45+2i for two-band VV/VH dB GeoTIFF, 46+2i for hand labels −1/0/1 and 117+i for JRC permanent water. Restore identical geotransforms, 512×512 EPSG:4326. The GitHub LICENSE, LICENSE.txt, LICENSE.md and guessed bucket catalog.json URLs returned 404. Public access and citation guidance do not establish permission to redistribute training imagery. Raw chips are excluded.

[Sentinel-1 RTC](https://planetarycomputer.microsoft.com/dataset/sentinel-1-rtc) courtesy Microsoft Planetary Computer, modified Copernicus Sentinel data 2025. File 153 is the ten-scene STAC search. Files 154–163 are bbox GeoTIFFs in scene order, VV and VH in linear power plus alpha. Reuse exact scene IDs, not newly sorted results. If the service changes, obtain the original STAC items, verify acquisition time and ID against urls.txt and export VV/VH with valid-data alpha on the same WGS84 crop. Using GRD in dB as RTC input would incorrectly transform it twice.

[Global Flood Database](https://developers.google.com/earth-engine/datasets/catalog/GLOBAL_FLOOD_DB_MODIS_EVENTS_V1) is a 250 m 2000–2018 event reference under CC BY-NC 4.0. It cannot verify 2025 scenes. No event raster was used in training or scoring. For earlier comparisons, register an Earth Engine cloud project and authenticate locally with earthengine authenticate. In the Code Editor filter GLOBAL_FLOOD_DB/MODIS_EVENTS/V1 by event dates and bounds, inspect clear views and permanent water and export flooded, duration and permanent-water bands at native resolution. For alternate SAR imagery filter COPERNICUS/S1_GRD by date, bounds, IW, orbit direction and VV/VH. Export georeferenced dB bands, train and validate a matching preprocessing chain separately. No Earth Engine identity was needed for this build.

[WorldPop](https://hub.worldpop.org/geodata/summary?id=73806), Bondarenko et al. 2025, DOI 10.5258/SOTON/WP00839. File 27 is the 2024 constrained India R2025A v1 GeoTIFF in persons per 3 arc-second grid cell. Initial transfer timed out at 357,875,747 bytes and a range probe returned the full stream. A full retry yielded 774,952,521 bytes. Review CC BY 4.0 and applicable ODbL requirements on the source page. [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) N20 E073, file 16, surface elevations including structures. File 26 is the adjoining tile, not needed in the city crop. Contains modified Copernicus DEM data. Review the product license and attribution before redistribution.
