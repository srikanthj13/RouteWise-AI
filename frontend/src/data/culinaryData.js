// Curated Culinary Radar for Indian Transit Corridors
// Famous station platform foods, highway dhabas, and regional journey delicacies

export const CULINARY_CORRIDORS = {
  // 1. Delhi <-> Jaipur / Rajasthan
  "delhi-jaipur": {
    corridorName: "Delhi - NCR to Pink City Highway & Rail Corridor",
    stops: [
      {
        id: "murthal-paratha",
        type: "dhaba",
        name: "Old Rao Hotel (Bhiwadi / Neemrana)",
        location: "Delhi-Jaipur Highway (NH-48)",
        signatureDish: "Tandoori Stuffed Paneer Parathas & Kadak Kulhad Chai",
        priceRange: "₹180 - ₹250",
        timing: "24 Hours Open",
        veg: true,
        highlight: "Famous highway stopover for road trips, served with huge dollops of white makhan.",
        recommendedFor: "Road & Bus Travelers",
        icon: "🧈"
      },
      {
        id: "alwar-kalakand",
        type: "station",
        name: "Alwar Junction Platform 1",
        location: "Alwar Railway Station",
        signatureDish: "Famous Alwar Mawa (Hot Milk Cake / Kalakand)",
        priceRange: "₹80 - ₹120",
        timing: "Morning to Midnight",
        veg: true,
        highlight: "Locals and train passengers flock to the platform stall for fresh, steaming hot kalakand.",
        recommendedFor: "Train Travelers (Shatabdi/Intercity)",
        icon: "🥛"
      },
      {
        id: "bandikui-kachori",
        type: "station",
        name: "Bandikui Junction Snack Kiosk",
        location: "Bandikui Railway Station",
        signatureDish: "Crispy Desi Ghee Pyaaz & Dal Kachori with Tangy Imli Chutney",
        priceRange: "₹40 - ₹60",
        timing: "07:00 AM - 09:00 PM",
        veg: true,
        highlight: "Freshly fried every 20 minutes when trains halt.",
        recommendedFor: "Train Travelers",
        icon: "🥟"
      },
      {
        id: "rawat-jaipur",
        type: "local",
        name: "Rawat Mishthan Bhandar (Near Jaipur Junction)",
        location: "Station Road, Jaipur",
        signatureDish: "World-Famous Mawa Kachori & Pyaaz Kachori",
        priceRange: "₹60 - ₹150",
        timing: "06:00 AM - 10:30 PM",
        veg: true,
        highlight: "Right outside Jaipur Railway Station. The quintessential welcome feast to Jaipur.",
        recommendedFor: "Arrival Breakfast / Evening Snack",
        icon: "✨"
      }
    ]
  },

  // 2. Delhi <-> Agra / Varanasi / Eastern UP
  "delhi-agra": {
    corridorName: "Yamuna Expressway & Taj Rail Corridor",
    stops: [
      {
        id: "mathura-peda",
        type: "station",
        name: "Mathura Junction Platform 1 & 2",
        location: "Mathura Railway Station",
        signatureDish: "Original Mathura Ke Pede (Rich caramelized milk fudge)",
        priceRange: "₹70 - ₹160",
        timing: "24 Hours Open",
        veg: true,
        highlight: "IRCTC certified stalls selling GI-tagged authentic brown khoya pedas.",
        recommendedFor: "Train Passengers (Gatimaan/Vande Bharat/Bhopal Shatabdi)",
        icon: "🥮"
      },
      {
        id: "yamuna-expressway-food",
        type: "dhaba",
        name: "Yamuna Expressway Mile 65 Hub",
        location: "Yamuna Expressway, Milepost 65",
        signatureDish: "Kulhad Masala Tea, South Indian Dosa & Fresh Chhole Bhature",
        priceRange: "₹150 - ₹300",
        timing: "24 Hours",
        veg: true,
        highlight: "Clean modern highway plaza with immaculate restrooms and fast drive-thru.",
        recommendedFor: "Expressway Travelers",
        icon: "☕"
      },
      {
        id: "agra-bedmi-puri",
        type: "local",
        name: "Deviram Sweets & Agra Cantt Kiosks",
        location: "Agra Cantt & Sadar Bazaar",
        signatureDish: "Bedmi Puri with Spicy Aloo Sabzi & Angoori Petha",
        priceRange: "₹50 - ₹120",
        timing: "07:00 AM - 02:00 PM",
        veg: true,
        highlight: "Traditional Agra breakfast served piping hot on leaf dona plates.",
        recommendedFor: "Morning Arrivals",
        icon: "🍲"
      }
    ]
  },

  // 3. Delhi <-> Chandigarh / Amritsar / Manali
  "delhi-amritsar": {
    corridorName: "Grand Trunk Road (GT Road) & Punjab Heartland Corridor",
    stops: [
      {
        id: "murthal-sukhdev",
        type: "dhaba",
        name: "Amrik Sukhdev (Murthal)",
        location: "NH-44, Murthal, Haryana",
        signatureDish: "Crispy Tandoori Aloo Pyaaz Paratha loaded with Fresh White Butter & Sweet Lassi",
        priceRange: "₹160 - ₹280",
        timing: "24 Hours Open",
        veg: true,
        highlight: "India's most iconic highway dhaba with hundreds of cars halting day and night.",
        recommendedFor: "Road & Volvo Bus Travelers",
        icon: "🥞"
      },
      {
        id: "ambala-kadhi",
        type: "station",
        name: "Ambala Cantt Junction Refreshment Room",
        location: "Ambala Cantt Railway Station",
        signatureDish: "Hot Kadhi Chawal with Ghee Tadka & Jalebi",
        priceRange: "₹80 - ₹130",
        timing: "06:00 AM - 11:00 PM",
        veg: true,
        highlight: "Historic Northern Railway hub famous for comfort comfort food during halts.",
        recommendedFor: "Vande Bharat & Shatabdi Commuters",
        icon: "🍛"
      },
      {
        id: "amritsar-kulcha",
        type: "local",
        name: "Bhai Kulwant Singh Kulchian Wale (Station Exit)",
        location: "Near Amritsar Railway Station",
        signatureDish: "Flaky Amritsari Chur-Chur Kulcha with Chhole and Spicy Tamarind Onion Chutney",
        priceRange: "₹100 - ₹180",
        timing: "08:00 AM - 04:00 PM",
        veg: true,
        highlight: "Baked in coal tandoor, smashed with pure ghee, served right on arrival.",
        recommendedFor: "Golden Temple Arrivals",
        icon: "🫓"
      }
    ]
  },

  // 4. Mumbai <-> Pune / Goa (Western Ghats)
  "mumbai-pune": {
    corridorName: "Mumbai-Pune Expressway & Western Ghats Rail",
    stops: [
      {
        id: "karjat-vada-pav",
        type: "station",
        name: "Karjat Station Platform Kiosks",
        location: "Karjat Junction Railway Station",
        signatureDish: "Legendary Karjat Batata Vada with spicy green chilly & dry red garlic chutney",
        priceRange: "₹25 - ₹40",
        timing: "05:00 AM - Midnight",
        veg: true,
        highlight: "Train passengers lean out of train windows as vendor cries of 'Karjat ka Vada!' echo through the ghats.",
        recommendedFor: "Deccan Queen & Goa Express Travelers",
        icon: "🥔"
      },
      {
        id: "lonavala-chikki-fudge",
        type: "dhaba",
        name: "Cooper's Fudge & Maganlal Chikki Hub",
        location: "Expressway Bypass / Lonavala",
        signatureDish: "Walnut Chocolate Fudge & Crushed Peanut Chikki",
        priceRange: "₹120 - ₹350",
        timing: "09:00 AM - 10:00 PM",
        veg: true,
        highlight: "The unmissable ghat pitstop to take edible souvenirs home.",
        recommendedFor: "Road & Expressway Travelers",
        icon: "🍫"
      },
      {
        id: "panvel-misal",
        type: "dhaba",
        name: "Dutt Snacks",
        location: "Old Mumbai-Pune Highway, Panvel",
        signatureDish: "Fiery Puneri Misal Pav with crispy farsan & cooling Taak (Chaas)",
        priceRange: "₹90 - ₹150",
        timing: "07:00 AM - 09:30 PM",
        veg: true,
        highlight: "Consistently rated Maharashtra's top breakfast pitstop.",
        recommendedFor: "Early Morning Road Travelers",
        icon: "🌶️"
      }
    ]
  },

  // 5. Bengaluru <-> Mysuru / Chennai / Kerala
  "bengaluru-mysuru": {
    corridorName: "Bengaluru-Mysuru Access Expressway & Southern Rail",
    stops: [
      {
        id: "maddur-vada",
        type: "station",
        name: "Maddur Tiffany's & Maddur Station Platform",
        location: "Maddur (Expressway & Station)",
        signatureDish: "Crispy Authentic Maddur Vade & Strong Southern Filter Coffee",
        priceRange: "₹40 - ₹80",
        timing: "06:30 AM - 10:00 PM",
        veg: true,
        highlight: "Invented at Maddur railway station in 1917, crisp on the edges and soft in the middle with sliced onions and curry leaves.",
        recommendedFor: "Vande Bharat & Expressway Travelers",
        icon: "☕"
      },
      {
        id: "mysuru-pak",
        type: "local",
        name: "Guru Sweets (Heritage Creator)",
        location: "Sayyaji Rao Road / Near Station, Mysuru",
        signatureDish: "Melt-in-mouth Original Ghee Mysore Pak",
        priceRange: "₹100 - ₹250",
        timing: "08:30 AM - 10:00 PM",
        veg: true,
        highlight: "From the ancestral royal sweet makers of the Mysore Maharaja Palace.",
        recommendedFor: "Arrival in Mysuru",
        icon: "🍯"
      }
    ]
  },

  // 6. Kolkata <-> Bhubaneswar / Puri
  "kolkata-puri": {
    corridorName: "East Coast Golden Beach & Rail Trail",
    stops: [
      {
        id: "kolaghat-dhaba",
        type: "dhaba",
        name: "Sher-e-Punjab Dhaba",
        location: "Kolaghat, NH-16 (Kolkata-Digha-Kharagpur Highway)",
        signatureDish: "Tarka Roti, Hot Paneer Butter Masala & Shaktigarh Langcha",
        priceRange: "₹120 - ₹260",
        timing: "24 Hours Open",
        veg: false,
        highlight: "A Bengali highway rite-of-passage with sweet langchas on the Roopnarayan riverbank.",
        recommendedFor: "Highway Travelers",
        icon: "🥘"
      },
      {
        id: "kharagpur-chai",
        type: "station",
        name: "Kharagpur Junction Platform 1",
        location: "World's 3rd Longest Railway Platform, Kharagpur",
        signatureDish: "Earthen Clay Bhar Chai & Singara (Bengali Samosa with Potato & Cauliflower)",
        priceRange: "₹30 - ₹50",
        timing: "24 Hours Open",
        veg: true,
        highlight: "Served in authentic terracotta earthen cups with fresh ginger cardamom brew.",
        recommendedFor: "Dhauli Express / Vande Bharat Travelers",
        icon: "🍵"
      },
      {
        id: "cuttack-dahibara",
        type: "station",
        name: "Cuttack Station & Station Square",
        location: "Cuttack Railway Station",
        signatureDish: "Cuttackia Dahibara Aloopdum with spicy Ghuguni & Sev",
        priceRange: "₹40 - ₹80",
        timing: "06:00 AM - 10:00 PM",
        veg: true,
        highlight: "Odisha's world-famous street food pairing soft curd vadas with rich potato curry.",
        recommendedFor: "Train Commuters passing through Cuttack",
        icon: "🥣"
      },
      {
        id: "puri-khaja",
        type: "local",
        name: "Nrisingha Sweets (Grand Road)",
        location: "Near Puri Railway Station & Temple",
        signatureDish: "Ghee Fried Crispy Jagannath Mahaprasad Khaja",
        priceRange: "₹70 - ₹200",
        timing: "07:00 AM - 10:00 PM",
        veg: true,
        highlight: "Multi-layered flaky sugar-glazed pastry blessed at the holy seaside shrine.",
        recommendedFor: "Arrival at Puri",
        icon: "🥠"
      }
    ]
  }
};

// Fallback generator for other Indian city pairs
export function getCulinaryGuide(source, destination) {
  const s = (source || "").toLowerCase().trim();
  const d = (destination || "").toLowerCase().trim();

  // Match direct keys
  for (const [key, corridor] of Object.entries(CULINARY_CORRIDORS)) {
    const [cSource, cDest] = key.split("-");
    if (
      (s.includes(cSource) && d.includes(cDest)) ||
      (s.includes(cDest) && d.includes(cSource))
    ) {
      return corridor;
    }
  }

  // Soft matching
  if (
    (s.includes("delhi") || d.includes("delhi")) &&
    (s.includes("jaipur") || d.includes("jaipur") || s.includes("udaipur") || d.includes("udaipur") || s.includes("jodhpur") || d.includes("jodhpur"))
  ) {
    return CULINARY_CORRIDORS["delhi-jaipur"];
  }

  if (
    (s.includes("delhi") || d.includes("delhi")) &&
    (s.includes("agra") || d.includes("agra") || s.includes("varanasi") || d.includes("varanasi") || s.includes("lucknow") || d.includes("lucknow"))
  ) {
    return CULINARY_CORRIDORS["delhi-agra"];
  }

  if (
    (s.includes("delhi") || d.includes("delhi")) &&
    (s.includes("amritsar") || d.includes("amritsar") || s.includes("chandigarh") || d.includes("chandigarh") || s.includes("manali") || d.includes("manali"))
  ) {
    return CULINARY_CORRIDORS["delhi-amritsar"];
  }

  if (
    (s.includes("mumbai") || d.includes("mumbai") || s.includes("pune") || d.includes("pune")) &&
    (s.includes("goa") || d.includes("goa") || s.includes("pune") || d.includes("pune"))
  ) {
    return CULINARY_CORRIDORS["mumbai-pune"];
  }

  if (
    (s.includes("bengaluru") || s.includes("bangalore") || d.includes("bengaluru") || d.includes("bangalore")) &&
    (s.includes("mysuru") || s.includes("mysore") || d.includes("mysuru") || d.includes("mysore") || s.includes("chennai") || d.includes("chennai") || s.includes("kochi") || d.includes("kochi"))
  ) {
    return CULINARY_CORRIDORS["bengaluru-mysuru"];
  }

  if (
    (s.includes("kolkata") || d.includes("kolkata") || s.includes("howrah") || d.includes("howrah")) &&
    (s.includes("bhubaneswar") || d.includes("bhubaneswar") || s.includes("puri") || d.includes("puri") || s.includes("cuttack") || d.includes("cuttack"))
  ) {
    return CULINARY_CORRIDORS["kolkata-puri"];
  }

  // Dynamic curated Indian traveler fallback
  return {
    corridorName: `${source} to ${destination} Transit Flavors`,
    stops: [
      {
        id: "pantry-chai",
        type: "station",
        name: "Indian Railways Platform Pantry Hub",
        location: `${source} & Connecting Junctions`,
        signatureDish: "Cardamom Adrak Kulhad Chai & Hot Samosas",
        priceRange: "₹20 - ₹40",
        timing: "Round the clock",
        veg: true,
        highlight: "Freshly brewed train platform tea, served with steamed samosas during scheduled halts.",
        recommendedFor: "Train Travelers",
        icon: "☕"
      },
      {
        id: "highway-dhaba-special",
        type: "dhaba",
        name: "National Highway Family Dhaba",
        location: `Midpoint Corridor between ${source} & ${destination}`,
        signatureDish: "Sev Tamatar / Dal Tadka with Butter Naan & Lassi",
        priceRange: "₹140 - ₹220",
        timing: "24 Hours Open",
        veg: true,
        highlight: "Charpai seating, open tandoor aroma, and sweet mint mouth freshener to recharge your trip.",
        recommendedFor: "Bus & Road Trips",
        icon: "🥘"
      },
      {
        id: "destination-welcome",
        type: "local",
        name: `${destination} Central Heritage Delicacies`,
        location: `Central ${destination}`,
        signatureDish: `Authentic Local Thali & Signature Sweets of ${destination}`,
        priceRange: "₹100 - ₹300",
        timing: "11:00 AM - 10:00 PM",
        veg: true,
        highlight: `Don't leave ${destination} without experiencing its traditional culinary secrets.`,
        recommendedFor: "Arrival Lunch & Dinner",
        icon: "✨"
      }
    ]
  };
}
