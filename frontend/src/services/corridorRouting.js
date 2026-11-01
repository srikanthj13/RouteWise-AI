/**
 * RouteWise AI - Corridor Routing Service
 * Mode-specific real route geometries:
 * - Bus / Road: OSRM highway driving network routing
 * - Train: Real Indian Railways track corridor geometries with verified station junction stops per train
 * - Flight: Great-Circle orthodromic geodesic trajectories between verified commercial airports
 */

import { getCityCoordinates } from "../data/cityCoordinates.js";

// ── 1. Verified Commercial Indian Airport Coordinates ────────────────────────
export const AIRPORT_NODES = {
  delhi: { code: "DEL", name: "Indira Gandhi International Airport", coords: [28.5562, 77.1000] },
  mumbai: { code: "BOM", name: "Chhatrapati Shivaji Maharaj International Airport", coords: [19.0896, 72.8656] },
  bengaluru: { code: "BLR", name: "Kempegowda International Airport", coords: [13.1986, 77.7066] },
  bangalore: { code: "BLR", name: "Kempegowda International Airport", coords: [13.1986, 77.7066] },
  chennai: { code: "MAA", name: "Chennai International Airport", coords: [12.9941, 80.1709] },
  kolkata: { code: "CCU", name: "Netaji Subhash Chandra Bose International Airport", coords: [22.6547, 88.4467] },
  hyderabad: { code: "HYD", name: "Rajiv Gandhi International Airport", coords: [17.2403, 78.4294] },
  jaipur: { code: "JAI", name: "Jaipur International Airport", coords: [26.8289, 75.8056] },
  goa: { code: "GOI", name: "Dabolim International Airport", coords: [15.3808, 73.8314] },
  ahmedabad: { code: "AMD", name: "Sardar Vallabhbhai Patel International Airport", coords: [23.0772, 72.6347] },
  pune: { code: "PNQ", name: "Pune International Airport", coords: [18.5822, 73.9197] },
  lucknow: { code: "LKO", name: "Chaudhary Charan Singh International Airport", coords: [26.7606, 80.8893] },
  varanasi: { code: "VNS", name: "Lal Bahadur Shastri International Airport", coords: [25.4524, 82.8593] },
  amritsar: { code: "ATQ", name: "Sri Guru Ram Dass Jee International Airport", coords: [31.7096, 74.7973] },
  chandigarh: { code: "IXC", name: "Shaheed Bhagat Singh International Airport", coords: [30.6735, 76.7885] },
  srinagar: { code: "SXR", name: "Sheikh ul-Alam International Airport", coords: [33.9871, 74.7741] },
  kochi: { code: "COK", name: "Cochin International Airport", coords: [10.1556, 76.3914] },
  guwahati: { code: "GAU", name: "Lokpriya Gopinath Bordoloi International Airport", coords: [26.1061, 91.5859] },
  bhubaneswar: { code: "BBI", name: "Biju Patnaik International Airport", coords: [20.2444, 85.8178] },
  dehradun: { code: "DED", name: "Jolly Grant Airport", coords: [30.1897, 78.1803] },
  udaipur: { code: "UDR", name: "Maharana Pratap Airport", coords: [24.6177, 73.8961] },
  jodhpur: { code: "JDH", name: "Jodhpur Airport", coords: [26.2511, 73.0489] },
  indore: { code: "IDR", name: "Devi Ahilyabai Holkar Airport", coords: [22.7217, 75.8011] },
  bhopal: { code: "BHO", name: "Raja Bhoj Airport", coords: [23.2875, 77.3378] },
  patna: { code: "PAT", name: "Jayprakash Narayan Airport", coords: [25.5913, 85.0880] },
  ranchi: { code: "IXR", name: "Birsa Munda Airport", coords: [23.3143, 85.3217] },
  surat: { code: "STV", name: "Surat International Airport", coords: [21.1142, 72.7419] },
  agra: { code: "AGR", name: "Agra Airport", coords: [27.1558, 77.9609] },
  coimbatore: { code: "CJB", name: "Coimbatore International Airport", coords: [11.0300, 77.0434] },
  madurai: { code: "IXM", name: "Madurai Airport", coords: [9.8345, 78.0934] },
  visakhapatnam: { code: "VTZ", name: "Visakhapatnam International Airport", coords: [17.7212, 83.2245] },
  vijayawada: { code: "VGA", name: "Vijayawada International Airport", coords: [16.5304, 80.7968] },
  tirupati: { code: "TIR", name: "Tirupati Airport", coords: [13.6325, 79.5434] },
  trivandrum: { code: "TRV", name: "Thiruvananthapuram International Airport", coords: [8.4821, 76.9200] },
  leh: { code: "IXL", name: "Kushok Bakula Rimpochee Airport", coords: [34.1359, 77.5465] },
};

// ── 2. Verified Indian Railway Station Coordinates ───────────────────────────
const STATIONS = {
  NDLS: { name: "New Delhi", code: "NDLS", coords: [28.6429, 77.2195] },
  DEC: { name: "Delhi Cantt", code: "DEC", coords: [28.5910, 77.1260] },
  DEE: { name: "Delhi Sarai Rohilla", code: "DEE", coords: [28.6635, 77.1865] },
  DLI: { name: "Old Delhi", code: "DLI", coords: [28.6619, 77.2280] },
  NZM: { name: "Hazrat Nizamuddin", code: "NZM", coords: [28.5880, 77.2530] },
  GGN: { name: "Gurgaon", code: "GGN", coords: [28.4720, 77.0175] },
  PTRD: { name: "Pataudi Road", code: "PTRD", coords: [28.3225, 76.7820] },
  RE: { name: "Rewari Junction", code: "RE", coords: [28.1965, 76.6210] },
  BWL: { name: "Bawal", code: "BWL", coords: [28.0820, 76.5880] },
  KRH: { name: "Khairthal", code: "KRH", coords: [27.7940, 76.6340] },
  AWR: { name: "Alwar Junction", code: "AWR", coords: [27.5710, 76.6120] },
  RHG: { name: "Rajgarh", code: "RHG", coords: [27.2340, 76.6260] },
  BKI: { name: "Bandikui Junction", code: "BKI", coords: [27.0515, 76.5740] },
  DO: { name: "Dausa", code: "DO", coords: [26.8920, 76.3380] },
  GADJ: { name: "Gandhinagar Jaipur", code: "GADJ", coords: [26.8830, 75.8040] },
  JP: { name: "Jaipur Junction", code: "JP", coords: [26.9195, 75.7875] },
  FDB: { name: "Faridabad", code: "FDB", coords: [28.4090, 77.3160] },
  BVH: { name: "Ballabhgarh", code: "BVH", coords: [28.3360, 77.3240] },
  PWL: { name: "Palwal", code: "PWL", coords: [28.1440, 77.3290] },
  KSV: { name: "Kosi Kalan", code: "KSV", coords: [27.7920, 77.4320] },
  MTJ: { name: "Mathura Junction", code: "MTJ", coords: [27.4924, 77.6737] },
  RKM: { name: "Raja Ki Mandi", code: "RKM", coords: [27.2010, 77.9940] },
  AGC: { name: "Agra Cantt", code: "AGC", coords: [27.1590, 77.9900] },
  CSMT: { name: "Mumbai CSMT", code: "CSMT", coords: [18.9400, 72.8350] },
  MMCT: { name: "Mumbai Central", code: "MMCT", coords: [18.9690, 72.8190] },
  DR: { name: "Dadar", code: "DR", coords: [19.0180, 72.8430] },
  TNA: { name: "Thane", code: "TNA", coords: [19.1860, 72.9750] },
  KYN: { name: "Kalyan Junction", code: "KYN", coords: [19.2360, 73.1300] },
  PNVL: { name: "Panvel", code: "PNVL", coords: [18.9890, 73.1200] },
  KJT: { name: "Karjat Junction", code: "KJT", coords: [18.9100, 73.3280] },
  LNL: { name: "Lonavala", code: "LNL", coords: [18.7550, 73.4070] },
  TGN: { name: "Talegaon", code: "TGN", coords: [18.7320, 73.6840] },
  CCH: { name: "Chinchwad", code: "CCH", coords: [18.6300, 73.7910] },
  SVJR: { name: "Shivajinagar", code: "SVJR", coords: [18.5320, 73.8520] },
  PUNE: { name: "Pune Junction", code: "PUNE", coords: [18.5280, 73.8740] },
  ROHA: { name: "Roha", code: "ROHA", coords: [18.4350, 73.1180] },
  MNI: { name: "Mangaon", code: "MNI", coords: [18.2520, 73.2870] },
  KHED: { name: "Khed", code: "KHED", coords: [17.7210, 73.3850] },
  CHI: { name: "Chiplun", code: "CHI", coords: [17.5320, 73.5210] },
  SGR: { name: "Sangameshwar Road", code: "SGR", coords: [17.1890, 73.5510] },
  RN: { name: "Ratnagiri", code: "RN", coords: [16.9810, 73.3330] },
  KKW: { name: "Kankavli", code: "KKW", coords: [16.2730, 73.7140] },
  KUDL: { name: "Kudal", code: "KUDL", coords: [16.0120, 73.6910] },
  THVM: { name: "Thivim", code: "THVM", coords: [15.6020, 73.8650] },
  KRMI: { name: "Karmali", code: "KRMI", coords: [15.4850, 73.9180] },
  MAO: { name: "Madgaon Junction", code: "MAO", coords: [15.2730, 73.9780] },
  SBC: { name: "KSR Bengaluru", code: "SBC", coords: [12.9780, 77.5690] },
  BNC: { name: "Bengaluru Cantt", code: "BNC", coords: [12.9930, 77.5980] },
  KJM: { name: "Krishnarajapuram", code: "KJM", coords: [13.0010, 77.6830] },
  BWT: { name: "Bangarapet", code: "BWT", coords: [12.9980, 78.1960] },
  KPN: { name: "Kuppam", code: "KPN", coords: [12.7520, 78.3610] },
  JTJ: { name: "Jolarpettai Junction", code: "JTJ", coords: [12.5640, 78.5810] },
  VN: { name: "Vaniyambadi", code: "VN", coords: [12.6840, 78.6210] },
  KPD: { name: "Katpadi Junction", code: "KPD", coords: [12.9690, 79.1380] },
  AJJ: { name: "Arakkonam Junction", code: "AJJ", coords: [13.0840, 79.6700] },
  PER: { name: "Perambur", code: "PER", coords: [13.1090, 80.2400] },
  MAS: { name: "Chennai Central", code: "MAS", coords: [13.0827, 80.2755] },
  HWH: { name: "Howrah Junction", code: "HWH", coords: [22.5857, 88.3418] },
  SRC: { name: "Santragachi", code: "SRC", coords: [22.5810, 88.2790] },
  MCA: { name: "Mecheda", code: "MCA", coords: [22.4280, 87.8690] },
  KGP: { name: "Kharagpur Junction", code: "KGP", coords: [22.3302, 87.3237] },
  BLDA: { name: "Belda", code: "BLDA", coords: [22.0830, 87.3480] },
  BLS: { name: "Balasore", code: "BLS", coords: [21.5030, 86.9320] },
  BHC: { name: "Bhadrak", code: "BHC", coords: [21.0560, 86.5120] },
  JJKR: { name: "Jajpur Keonjhar Road", code: "JJKR", coords: [20.9510, 86.1360] },
  CTC: { name: "Cuttack Junction", code: "CTC", coords: [20.4625, 85.8830] },
  BBS: { name: "Bhubaneswar", code: "BBS", coords: [20.2724, 85.8338] },
  GZB: { name: "Ghaziabad", code: "GZB", coords: [28.6650, 77.4310] },
  ALJN: { name: "Aligarh Junction", code: "ALJN", coords: [27.8974, 78.0880] },
  TDL: { name: "Tundla Junction", code: "TDL", coords: [27.2080, 78.2410] },
  ETW: { name: "Etawah", code: "ETW", coords: [26.7780, 79.0270] },
  CNB: { name: "Kanpur Central", code: "CNB", coords: [26.4540, 80.3500] },
  FTP: { name: "Fatehpur", code: "FTP", coords: [25.9260, 80.8120] },
  PRYJ: { name: "Prayagraj Junction", code: "PRYJ", coords: [25.4470, 81.8280] },
  MZP: { name: "Mirzapur", code: "MZP", coords: [25.1480, 82.5690] },
  BSB: { name: "Varanasi Junction", code: "BSB", coords: [25.3280, 82.9860] },
  PNP: { name: "Panipat Junction", code: "PNP", coords: [29.3900, 76.9630] },
  KUN: { name: "Karnal", code: "KUN", coords: [29.6860, 76.9890] },
  KKDE: { name: "Kurukshetra Junction", code: "KKDE", coords: [29.9690, 76.8780] },
  UMB: { name: "Ambala Cantt", code: "UMB", coords: [30.3340, 76.8280] },
  LDH: { name: "Ludhiana Junction", code: "LDH", coords: [30.9010, 75.8570] },
  PGW: { name: "Phagwara", code: "PGW", coords: [31.2180, 75.7710] },
  JUC: { name: "Jalandhar City", code: "JUC", coords: [31.3260, 75.5760] },
  BEAS: { name: "Beas Junction", code: "BEAS", coords: [31.5170, 75.2970] },
  ASR: { name: "Amritsar Junction", code: "ASR", coords: [31.6340, 74.8650] },
  CDG: { name: "Chandigarh Junction", code: "CDG", coords: [30.7020, 76.8230] },
  BVI: { name: "Borivali", code: "BVI", coords: [19.2290, 72.8570] },
  VAPI: { name: "Vapi", code: "VAPI", coords: [20.3710, 72.9040] },
  BL: { name: "Valsad", code: "BL", coords: [20.6110, 72.9340] },
  ST: { name: "Surat", code: "ST", coords: [21.2050, 72.8410] },
  BH: { name: "Bharuch Junction", code: "BH", coords: [21.7050, 72.9980] },
  BRC: { name: "Vadodara Junction", code: "BRC", coords: [22.3110, 73.1810] },
  ANND: { name: "Anand Junction", code: "ANND", coords: [22.5560, 72.9510] },
  ND: { name: "Nadiad Junction", code: "ND", coords: [22.6910, 72.8620] },
  ADI: { name: "Ahmedabad Junction", code: "ADI", coords: [23.0225, 72.6010] },
  KOTA: { name: "Kota Junction", code: "KOTA", coords: [25.2180, 75.8640] },
  SWM: { name: "Sawai Madhopur", code: "SWM", coords: [26.0120, 76.3540] },
  RTM: { name: "Ratlam Junction", code: "RTM", coords: [23.3320, 75.0390] },
  HPU: { name: "Hapur", code: "HPU", coords: [28.7290, 77.7780] },
  MB: { name: "Moradabad Junction", code: "MB", coords: [28.8350, 78.7760] },
  BE: { name: "Bareilly Junction", code: "BE", coords: [28.3420, 79.4180] },
  SPN: { name: "Shahjahanpur", code: "SPN", coords: [27.8790, 79.9120] },
  HRI: { name: "Hardoi", code: "HRI", coords: [27.3940, 80.1310] },
  LKO: { name: "Lucknow Charbagh", code: "LKO", coords: [26.8320, 80.9220] },
};

function makeStationList(codes, haltDetails = {}) {
  return codes.map((code, idx) => {
    const st = STATIONS[code] || { name: code, code, coords: [20.59, 78.96] };
    const isTerminus = idx === 0 || idx === codes.length - 1;
    const isJunction = st.name.toLowerCase().includes("junction") || st.name.toLowerCase().includes("jn");
    return {
      ...st,
      type: isTerminus ? "terminus" : isJunction ? "junction" : "stop",
      halt: haltDetails[code] || (isTerminus ? undefined : "2m"),
    };
  });
}

// ── 3. Train-Specific Official Routes, Schedules & Distances ─────────────────
export const SPECIFIC_TRAIN_ROUTES = {
  // ── Delhi -> Jaipur ──
  "12015": {
    number: "12015",
    name: "Ajmer Shatabdi Express",
    source: "Delhi",
    destination: "Jaipur",
    distanceKm: 308,
    durationMinutes: 270,
    stations: makeStationList(
      ["NDLS", "DEC", "GGN", "RE", "AWR", "BKI", "GADJ", "JP"],
      { DEC: "2m", GGN: "2m", RE: "2m", AWR: "3m", BKI: "2m", GADJ: "3m" }
    ),
  },
  "12986": {
    number: "12986",
    name: "Delhi Sarai Rohilla - Jaipur Double Decker Express",
    source: "Delhi",
    destination: "Jaipur",
    distanceKm: 303,
    durationMinutes: 270,
    stations: makeStationList(
      ["DEE", "DEC", "GGN", "AWR", "DO", "GADJ", "JP"],
      { DEC: "2m", GGN: "2m", AWR: "3m", DO: "2m", GADJ: "3m" }
    ),
  },
  "20978": {
    number: "20978",
    name: "Delhi Cantt - Ajmer Vande Bharat Express",
    source: "Delhi",
    destination: "Jaipur",
    distanceKm: 294,
    durationMinutes: 230,
    stations: makeStationList(
      ["DEC", "GGN", "RE", "AWR", "JP"],
      { GGN: "2m", RE: "2m", AWR: "2m" }
    ),
  },

  // ── Jaipur -> Delhi ──
  "12016": {
    number: "12016",
    name: "New Delhi Shatabdi Express",
    source: "Jaipur",
    destination: "Delhi",
    distanceKm: 308,
    durationMinutes: 275,
    stations: makeStationList(
      ["JP", "GADJ", "BKI", "AWR", "RE", "GGN", "DEC", "NDLS"],
      { GADJ: "3m", BKI: "2m", AWR: "3m", RE: "2m", GGN: "2m", DEC: "2m" }
    ),
  },
  "12985": {
    number: "12985",
    name: "Jaipur - Delhi Sarai Rohilla Double Decker Express",
    source: "Jaipur",
    destination: "Delhi",
    distanceKm: 303,
    durationMinutes: 270,
    stations: makeStationList(
      ["JP", "GADJ", "DO", "AWR", "GGN", "DEC", "DEE"],
      { GADJ: "3m", DO: "2m", AWR: "3m", GGN: "2m", DEC: "2m" }
    ),
  },
  "20977": {
    number: "20977",
    name: "Ajmer - Delhi Cantt Vande Bharat Express",
    source: "Jaipur",
    destination: "Delhi",
    distanceKm: 294,
    durationMinutes: 235,
    stations: makeStationList(
      ["JP", "AWR", "RE", "GGN", "DEC"],
      { AWR: "2m", RE: "2m", GGN: "2m" }
    ),
  },

  // ── Delhi -> Agra ──
  "12050": {
    number: "12050",
    name: "Gatimaan Express (Fastest)",
    source: "Delhi",
    destination: "Agra",
    distanceKm: 188,
    durationMinutes: 100,
    stations: makeStationList(["NZM", "AGC"]),
  },
  "12049": {
    number: "12049",
    name: "Gatimaan Express",
    source: "Agra",
    destination: "Delhi",
    distanceKm: 188,
    durationMinutes: 105,
    stations: makeStationList(["AGC", "NZM"]),
  },
  "12002": {
    number: "12002",
    name: "Bhopal Shatabdi Express",
    source: "Delhi",
    destination: "Agra",
    distanceKm: 195,
    durationMinutes: 115,
    stations: makeStationList(["NDLS", "MTJ", "AGC"], { MTJ: "2m" }),
  },
  "12001": {
    number: "12001",
    name: "New Delhi Shatabdi Express",
    source: "Agra",
    destination: "Delhi",
    distanceKm: 195,
    durationMinutes: 120,
    stations: makeStationList(["AGC", "MTJ", "NDLS"], { MTJ: "2m" }),
  },
  "12280": {
    number: "12280",
    name: "Taj Express",
    source: "Delhi",
    destination: "Agra",
    distanceKm: 195,
    durationMinutes: 175,
    stations: makeStationList(["NDLS", "NZM", "FDB", "MTJ", "RKM", "AGC"], { NZM: "2m", FDB: "2m", MTJ: "5m", RKM: "2m" }),
  },
  "12279": {
    number: "12279",
    name: "Taj Express",
    source: "Agra",
    destination: "Delhi",
    distanceKm: 195,
    durationMinutes: 180,
    stations: makeStationList(["AGC", "RKM", "MTJ", "FDB", "NZM", "NDLS"], { RKM: "2m", MTJ: "5m", FDB: "2m", NZM: "2m" }),
  },

  // ── Mumbai -> Pune ──
  "12124": {
    number: "12124",
    name: "Deccan Queen Express",
    source: "Pune",
    destination: "Mumbai",
    distanceKm: 192,
    durationMinutes: 190,
    stations: makeStationList(["PUNE", "LNL", "KJT", "DR", "CSMT"], { LNL: "2m", KJT: "2m", DR: "2m" }),
  },
  "12123": {
    number: "12123",
    name: "Deccan Queen Express",
    source: "Mumbai",
    destination: "Pune",
    distanceKm: 192,
    durationMinutes: 190,
    stations: makeStationList(["CSMT", "DR", "KJT", "LNL", "PUNE"], { DR: "2m", KJT: "2m", LNL: "2m" }),
  },
  "12126": {
    number: "12126",
    name: "Pragati Express",
    source: "Pune",
    destination: "Mumbai",
    distanceKm: 192,
    durationMinutes: 195,
    stations: makeStationList(["PUNE", "LNL", "PNVL", "TNA", "DR", "CSMT"], { LNL: "2m", PNVL: "3m", TNA: "2m", DR: "2m" }),
  },
  "12125": {
    number: "12125",
    name: "Pragati Express",
    source: "Mumbai",
    destination: "Pune",
    distanceKm: 192,
    durationMinutes: 195,
    stations: makeStationList(["CSMT", "DR", "TNA", "PNVL", "LNL", "PUNE"], { DR: "2m", TNA: "2m", PNVL: "3m", LNL: "2m" }),
  },
  "11010": {
    number: "11010",
    name: "Sinhagad Express",
    source: "Pune",
    destination: "Mumbai",
    distanceKm: 192,
    durationMinutes: 210,
    stations: makeStationList(["PUNE", "SVJR", "CCH", "LNL", "KJT", "KYN", "TNA", "DR", "CSMT"]),
  },
  "11009": {
    number: "11009",
    name: "Sinhagad Express",
    source: "Mumbai",
    destination: "Pune",
    distanceKm: 192,
    durationMinutes: 210,
    stations: makeStationList(["CSMT", "DR", "TNA", "KYN", "KJT", "LNL", "CCH", "SVJR", "PUNE"]),
  },

  // ── Bengaluru -> Chennai ──
  "20608": {
    number: "20608",
    name: "Mysore Chennai Vande Bharat Express",
    source: "Bengaluru",
    destination: "Chennai",
    distanceKm: 359,
    durationMinutes: 265,
    stations: makeStationList(["SBC", "KPD", "MAS"], { KPD: "2m" }),
  },
  "20607": {
    number: "20607",
    name: "Chennai Mysore Vande Bharat Express",
    source: "Chennai",
    destination: "Bengaluru",
    distanceKm: 359,
    durationMinutes: 265,
    stations: makeStationList(["MAS", "KPD", "SBC"], { KPD: "2m" }),
  },
  "12028": {
    number: "12028",
    name: "Chennai Shatabdi Express",
    source: "Bengaluru",
    destination: "Chennai",
    distanceKm: 359,
    durationMinutes: 295,
    stations: makeStationList(["SBC", "BNC", "JTJ", "KPD", "MAS"], { BNC: "2m", JTJ: "2m", KPD: "2m" }),
  },
  "12027": {
    number: "12027",
    name: "Bengaluru Shatabdi Express",
    source: "Chennai",
    destination: "Bengaluru",
    distanceKm: 359,
    durationMinutes: 300,
    stations: makeStationList(["MAS", "KPD", "JTJ", "BNC", "SBC"], { KPD: "2m", JTJ: "2m", BNC: "2m" }),
  },
  "12608": {
    number: "12608",
    name: "Lalbagh Express",
    source: "Bengaluru",
    destination: "Chennai",
    distanceKm: 359,
    durationMinutes: 355,
    stations: makeStationList(
      ["SBC", "BNC", "KJM", "BWT", "KPN", "JTJ", "VN", "KPD", "AJJ", "PER", "MAS"],
      { BNC: "2m", KJM: "2m", BWT: "2m", KPN: "2m", JTJ: "2m", VN: "2m", KPD: "2m", AJJ: "2m", PER: "2m" }
    ),
  },

  // ── Kolkata / Howrah -> Bhubaneswar ──
  "22895": {
    number: "22895",
    name: "Howrah Puri Vande Bharat Express",
    source: "Kolkata",
    destination: "Bhubaneswar",
    distanceKm: 437,
    durationMinutes: 325,
    stations: makeStationList(["HWH", "KGP", "BLS", "BHC", "JJKR", "CTC", "BBS"], { KGP: "2m", BLS: "2m", BHC: "2m", JJKR: "2m", CTC: "2m" }),
  },
  "22896": {
    number: "22896",
    name: "Puri Howrah Vande Bharat Express",
    source: "Bhubaneswar",
    destination: "Kolkata",
    distanceKm: 437,
    durationMinutes: 335,
    stations: makeStationList(["BBS", "CTC", "JJKR", "BHC", "BLS", "KGP", "HWH"], { CTC: "2m", JJKR: "2m", BHC: "2m", BLS: "2m", KGP: "2m" }),
  },
  "12277": {
    number: "12277",
    name: "Howrah Puri Shatabdi Express",
    source: "Kolkata",
    destination: "Bhubaneswar",
    distanceKm: 437,
    durationMinutes: 345,
    stations: makeStationList(["HWH", "KGP", "BLS", "BHC", "JJKR", "CTC", "BBS"], { KGP: "5m", BLS: "3m", BHC: "2m", JJKR: "2m", CTC: "3m" }),
  },
  "12821": {
    number: "12821",
    name: "Dhauli Express",
    source: "Kolkata",
    destination: "Bhubaneswar",
    distanceKm: 437,
    durationMinutes: 430,
    stations: makeStationList(
      ["HWH", "SRC", "MCA", "KGP", "BLDA", "BLS", "BHC", "JJKR", "CTC", "BBS"],
      { SRC: "2m", MCA: "2m", KGP: "5m", BLDA: "2m", BLS: "5m", BHC: "3m", JJKR: "2m", CTC: "5m" }
    ),
  },

  // ── Delhi -> Varanasi ──
  "22436": {
    number: "22436",
    name: "Varanasi Vande Bharat Express",
    source: "Delhi",
    destination: "Varanasi",
    distanceKm: 759,
    durationMinutes: 480,
    stations: makeStationList(["NDLS", "CNB", "PRYJ", "BSB"], { CNB: "5m", PRYJ: "4m" }),
  },
  "22435": {
    number: "22435",
    name: "New Delhi Vande Bharat Express",
    source: "Varanasi",
    destination: "Delhi",
    distanceKm: 759,
    durationMinutes: 480,
    stations: makeStationList(["BSB", "PRYJ", "CNB", "NDLS"], { PRYJ: "4m", CNB: "5m" }),
  },
  "12560": {
    number: "12560",
    name: "Shiv Ganga Express",
    source: "Delhi",
    destination: "Varanasi",
    distanceKm: 759,
    durationMinutes: 695,
    stations: makeStationList(["NDLS", "PRYJ", "BSB"], { PRYJ: "5m" }),
  },

  // ── Delhi -> Amritsar ──
  "22487": {
    number: "22487",
    name: "Amritsar Vande Bharat Express",
    source: "Delhi",
    destination: "Amritsar",
    distanceKm: 448,
    durationMinutes: 315,
    stations: makeStationList(["DLI", "UMB", "LDH", "JUC", "BEAS", "ASR"], { UMB: "2m", LDH: "2m", JUC: "2m", BEAS: "2m" }),
  },
  "12029": {
    number: "12029",
    name: "Swarna Shatabdi Express",
    source: "Delhi",
    destination: "Amritsar",
    distanceKm: 448,
    durationMinutes: 365,
    stations: makeStationList(["NDLS", "UMB", "LDH", "PGW", "JUC", "BEAS", "ASR"], { UMB: "3m", LDH: "5m", PGW: "2m", JUC: "3m", BEAS: "2m" }),
  },

  // ── Mumbai -> Goa ──
  "22229": {
    number: "22229",
    name: "Goa Vande Bharat Express",
    source: "Mumbai",
    destination: "Goa",
    distanceKm: 586,
    durationMinutes: 465,
    stations: makeStationList(["CSMT", "DR", "TNA", "PNVL", "KHED", "RN", "KKW", "THVM", "MAO"], { DR: "2m", TNA: "2m", PNVL: "3m", KHED: "2m", RN: "5m", KKW: "2m", THVM: "2m" }),
  },
  "22119": {
    number: "22119",
    name: "Tejas Express",
    source: "Mumbai",
    destination: "Goa",
    distanceKm: 586,
    durationMinutes: 510,
    stations: makeStationList(["CSMT", "DR", "TNA", "PNVL", "CHI", "RN", "KUDL", "KRMI", "MAO"], { DR: "2m", TNA: "2m", PNVL: "3m", CHI: "2m", RN: "5m", KUDL: "2m", KRMI: "2m" }),
  },
  "10103": {
    number: "10103",
    name: "Mandovi Express",
    source: "Mumbai",
    destination: "Goa",
    distanceKm: 586,
    durationMinutes: 690,
    stations: makeStationList(
      ["CSMT", "DR", "TNA", "PNVL", "MNI", "KHED", "CHI", "SGR", "RN", "KKW", "KUDL", "THVM", "KRMI", "MAO"],
      { DR: "2m", TNA: "2m", PNVL: "3m", MNI: "2m", KHED: "2m", CHI: "2m", SGR: "2m", RN: "5m", KKW: "2m", KUDL: "2m", THVM: "2m", KRMI: "2m" }
    ),
  },

  // ── Mumbai -> Ahmedabad ──
  "20901": {
    number: "20901",
    name: "Ahmedabad Vande Bharat",
    source: "Mumbai",
    destination: "Ahmedabad",
    distanceKm: 493,
    durationMinutes: 315,
    stations: makeStationList(["MMCT", "BVI", "ST", "BRC", "ADI"], { BVI: "2m", ST: "3m", BRC: "3m" }),
  },
  "12009": {
    number: "12009",
    name: "Shatabdi Express",
    source: "Mumbai",
    destination: "Ahmedabad",
    distanceKm: 493,
    durationMinutes: 385,
    stations: makeStationList(["MMCT", "BVI", "VAPI", "ST", "BH", "BRC", "ANND", "ND", "ADI"], { BVI: "2m", VAPI: "2m", ST: "3m", BH: "2m", BRC: "3m", ANND: "2m", ND: "2m" }),
  },

  // ── Delhi -> Mumbai ──
  "12952": {
    number: "12952",
    name: "Mumbai Rajdhani Express",
    source: "Delhi",
    destination: "Mumbai",
    distanceKm: 1386,
    durationMinutes: 940,
    stations: makeStationList(["NDLS", "KOTA", "BRC", "ST", "BVI", "MMCT"], { KOTA: "5m", BRC: "8m", ST: "5m", BVI: "2m" }),
  },
  "12954": {
    number: "12954",
    name: "August Kranti Rajdhani",
    source: "Delhi",
    destination: "Mumbai",
    distanceKm: 1377,
    durationMinutes: 1010,
    stations: makeStationList(
      ["NZM", "MTJ", "SWM", "KOTA", "RTM", "BRC", "BH", "ST", "BL", "VAPI", "BVI", "MMCT"],
      { MTJ: "2m", SWM: "2m", KOTA: "5m", RTM: "5m", BRC: "8m", BH: "2m", ST: "5m", BL: "2m", VAPI: "2m", BVI: "2m" }
    ),
  },
};

// ── 4. Retrieve Train-Specific Route Geometry & Stations ─────────────────────
export function getSpecificTrainRoute(trainNumber, sourceCity, destCity, trainName = "") {
  let num = trainNumber ? String(trainNumber).trim() : "";
  if (!num && trainName) {
    const match = trainName.match(/\b(\d{5})\b/);
    if (match) num = match[1];
  }

  // 1. Direct match by train number
  if (num && SPECIFIC_TRAIN_ROUTES[num]) {
    const entry = SPECIFIC_TRAIN_ROUTES[num];
    const stations = entry.stations;
    return {
      status: "ok",
      type: "train",
      trainNumber: entry.number,
      trainName: entry.name,
      distanceKm: entry.distanceKm,
      durationMinutes: entry.durationMinutes,
      stations,
      stops: stations.filter((st) => st.type !== "terminus"),
      coordinates: stations.map((st) => st.coords),
    };
  }

  // 2. Fallback to corridor-specific train lookup if catalogued
  const s = sourceCity ? sourceCity.trim().toLowerCase() : "";
  const d = destCity ? destCity.trim().toLowerCase() : "";

  // Search in SPECIFIC_TRAIN_ROUTES for matching corridor
  const corridorMatches = Object.values(SPECIFIC_TRAIN_ROUTES).filter(
    (t) => t.source.toLowerCase() === s && t.destination.toLowerCase() === d
  );

  if (corridorMatches.length > 0) {
    const fallbackTrain = corridorMatches[0];
    const stations = fallbackTrain.stations;
    return {
      status: "ok",
      type: "train",
      trainNumber: fallbackTrain.number,
      trainName: fallbackTrain.name,
      distanceKm: fallbackTrain.distanceKm,
      durationMinutes: fallbackTrain.durationMinutes,
      stations,
      stops: stations.filter((st) => st.type !== "terminus"),
      coordinates: stations.map((st) => st.coords),
    };
  }

  // Check reverse corridor
  const reverseMatches = Object.values(SPECIFIC_TRAIN_ROUTES).filter(
    (t) => t.source.toLowerCase() === d && t.destination.toLowerCase() === s
  );

  if (reverseMatches.length > 0) {
    const orig = reverseMatches[0];
    const reversedStations = [...orig.stations].reverse();
    return {
      status: "ok",
      type: "train",
      trainNumber: orig.number,
      trainName: orig.name,
      distanceKm: orig.distanceKm,
      durationMinutes: orig.durationMinutes,
      stations: reversedStations,
      stops: reversedStations.filter((st) => st.type !== "terminus"),
      coordinates: reversedStations.map((st) => st.coords),
    };
  }

  // 3. Verified information unavailable - DO NOT fabricate fake routes or stations
  return null;
}

// ── 5. Great-Circle Geodesic Flight Trajectory Interpolator ──────────────────
export function getGreatCircleArc(start, end, numPoints = 28) {
  const [lat1, lon1] = start;
  const [lat2, lon2] = end;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;

  const phi1 = toRad(lat1);
  const lambda1 = toRad(lon1);
  const phi2 = toRad(lat2);
  const lambda2 = toRad(lon2);

  const d = 2 * Math.asin(
    Math.sqrt(
      Math.sin((phi2 - phi1) / 2) ** 2 +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin((lambda2 - lambda1) / 2) ** 2
    )
  );

  if (d < 1e-6) return [start, end];

  const points = [];
  for (let i = 0; i <= numPoints; i++) {
    const f = i / numPoints;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(phi1) * Math.cos(lambda1) + B * Math.cos(phi2) * Math.cos(lambda2);
    const y = A * Math.cos(phi1) * Math.sin(lambda1) + B * Math.cos(phi2) * Math.sin(lambda2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);
    const phi = Math.atan2(z, Math.sqrt(x * x + y * y));
    const lambda = Math.atan2(y, x);
    points.push([toDeg(phi), toDeg(lambda)]);
  }
  return points;
}

// ── 6. Retrieve Flight Orthodromic Airway Route ──────────────────────────────
export function getFlightRoute(sourceCity, destCity) {
  if (!sourceCity || !destCity) return null;
  const s = sourceCity.trim().toLowerCase();
  const d = destCity.trim().toLowerCase();

  const srcAirport = AIRPORT_NODES[s];
  const destAirport = AIRPORT_NODES[d];

  if (!srcAirport || !destAirport) return null;

  const arcPoints = getGreatCircleArc(srcAirport.coords, destAirport.coords, 32);
  const midPoint = arcPoints[Math.floor(arcPoints.length / 2)];

  return {
    srcAirport,
    destAirport,
    coordinates: arcPoints,
    waypoints: [
      { name: `${srcAirport.code} Takeoff & Climb`, coords: arcPoints[2] || srcAirport.coords, phase: "Climb" },
      { name: "Enroute Waypoint (Cruising Flight Level 330)", coords: midPoint, phase: "Cruise" },
      { name: `${destAirport.code} Approach & Descent`, coords: arcPoints[arcPoints.length - 3] || destAirport.coords, phase: "Descent" },
    ],
  };
}

// ── 7. OSRM Road Highway Route (Bus / Road Transit) ──────────────────────────
const osrmCache = new Map();

export async function getRoadRouteOSRM(startCoords, endCoords) {
  if (!startCoords || !endCoords) return null;
  const [lat1, lon1] = startCoords;
  const [lat2, lon2] = endCoords;

  const cacheKey = `${lat1.toFixed(4)},${lon1.toFixed(4)}-${lat2.toFixed(4)},${lon2.toFixed(4)}`;
  if (osrmCache.has(cacheKey)) {
    return osrmCache.get(cacheKey);
  }

  const url = `https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${lon2},${lat2}?overview=full&geometries=geojson`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`OSRM HTTP error: ${res.status}`);
    }

    const data = await res.json();
    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      throw new Error("No driving route returned by OSRM");
    }

    const route = data.routes[0];
    const coordinates = route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
    const distanceKm = Math.round(route.distance / 1000);
    const durationMinutes = Math.round(route.duration / 60);

    const result = {
      coordinates,
      distanceKm,
      durationMinutes,
      source: "OSRM Public Routing",
    };

    osrmCache.set(cacheKey, result);
    return result;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn("OSRM road routing fallback:", err.message);
    return null;
  }
}
