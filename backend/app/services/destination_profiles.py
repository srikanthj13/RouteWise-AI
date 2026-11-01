from __future__ import annotations


DESTINATION_PROFILES: dict[str, dict[str, dict[str, list[str]]]] = {
    "goa": {
        "peaceful": {
            "morning": ["Morjim Beach sunrise walk", "Ashwem Beach quiet breakfast", "Salim Ali Bird Sanctuary mangrove boat ride"],
            "afternoon": ["Fontainhas Latin Quarter heritage stroll", "Divar Island village cycle circuit", "Chorao Island slow lunch"],
            "evening": ["Mandrem cliff sunset view", "Quiet beach shack candlelit dinner", "Riverside acoustic music at Siolim"],
        },
        "party": {
            "morning": ["Late brunch in Anjuna / Assagao", "Cliffside juice & coffee at Vagator", "Water sports at Baga & Calangute"],
            "afternoon": ["Beach club lounging in Candolim", "Scooter ride to Chapora Fort", "Sunset cocktail prep at Vagator"],
            "evening": ["Tito's Lane nightlife & dancing", "Hilltop / Thalassa electronic vibes", "Late-night beachside DJ set in Anjuna"],
        },
        "devotional": {
            "morning": ["Mangueshi Temple darshan in Priol", "Shanta Durga Temple prayer visit", "Quiet reflection at Mahadev Temple Tambdi Surla"],
            "afternoon": ["Satvik vegetarian meal near Ponda", "Sahakari Spice Plantation tour", "Relaxed Mandovi riverbank break"],
            "evening": ["Basilica of Bom Jesus Old Goa evening peace", "Se Cathedral gardens walk", "Early dinner and rest"],
        },
        "family": {
            "morning": ["Dolphin-spotting cruise from Sinquerim", "Calm swimming at Colva or Benaulim", "Aguada Fort lighthouse view"],
            "afternoon": ["Old Goa heritage church walk", "Goan fish curry lunch in Panaji", "Fontainhas colorful photo walk"],
            "evening": ["Mandovi river sunset cultural cruise", "Family seafood dinner by the shore", "Local handicraft shopping in Panaji"],
        },
    },
    "jaipur": {
        "peaceful": {
            "morning": ["Sisodia Rani Garden sunrise stroll", "Kanak Vrindavan landscaped gardens", "Early morning Nahargarh Fort valley vista"],
            "afternoon": ["City Palace courtyards & museum", "Bagru natural block-print artisan studio", "Quiet cafe in C-Scheme"],
            "evening": ["Jal Mahal promenade twilight view", "Traditional Rajasthani thali with sarangi music", "Albert Hall Museum illuminated exterior"],
        },
        "party": {
            "morning": ["Artisan brunch in C-Scheme / Malviya Nagar", "Patrika Gate photography trail", "Poolside reset"],
            "afternoon": ["Amer Fort open jeep ride", "Rooftop brewery overlooking Aravallis", "Bapu Bazaar & Johari Bazaar street shopping"],
            "evening": ["MI Road cocktail lounges", "Live Sufi night in civil lines", "Midnight lassi & kulfi run at Statue Circle"],
        },
        "devotional": {
            "morning": ["Govind Dev Ji Temple mangala aarti", "Birla Mandir white marble sanctuary", "Galtaji (Monkey Temple) sacred kunds"],
            "afternoon": ["Satvik meal at LMB Johari Bazaar", "Walk through old-city havelis", "Moti Dungri Ganesh Temple darshan"],
            "evening": ["Peaceful aarti at Khole Ke Hanuman Ji", "Light evening khichdi dinner", "Early rest"],
        },
        "family": {
            "morning": ["Amer Fort elephant path & mirror palace", "Jal Mahal lake photo stop", "Hawa Mahal facade walk"],
            "afternoon": ["Jantar Mantar giant astronomical sundials", "Rawat Mishthan Bhandar pyaaz kachori stop", "City Palace museum"],
            "evening": ["Chokhi Dhani ethnic village fair with folk dancers", "Puppet shows & camel rides", "Grand Rajasthani family feast"],
        },
    },
    "delhi": {
        "peaceful": {
            "morning": ["Sunder Nursery heritage botanical garden walk", "Lodhi Art District mural stroll", "Breakfast at Khan Market book cafes"],
            "afternoon": ["National Gallery of Modern Art (NGMA)", "Humayun's Tomb Mughal architecture circuit", "Craft Museum relaxed courtyards"],
            "evening": ["India Habitat Centre open courtyards", "Classical music recital or play at Mandi House", "Peaceful dinner at Pandara Road"],
        },
        "party": {
            "morning": ["Late breakfast at Champa Gali, Saket", "Street fashion thrifting in Majnu Ka Tila", "Dilli Haat artisan browsing"],
            "afternoon": ["Hauz Khas Village lakeside cafes", "Cyber Hub brewery hopping", "Connaught Place heritage colonial walk"],
            "evening": ["GK / Mehrauli rooftop cocktail bars", "Live band gig in Connaught Place", "Midnight paratha run at Moolchand"],
        },
        "devotional": {
            "morning": ["Gurudwara Bangla Sahib morning prayer & Sarovar walk", "Akshardham Temple architecture & exhibitions", "Lotus Temple silent meditation"],
            "afternoon": ["Langar community meal at Bangla Sahib", "Birla Mandir (Laxminarayan Temple)", "Fatehpuri Masjid Old Delhi stroll"],
            "evening": ["Nizamuddin Dargah soul-stirring Sufi Qawwali", "Matka Peer spiritual stop", "Simple Mughlai dinner"],
        },
        "family": {
            "morning": ["National Rail Museum joy ride", "India Gate & Kartavya Path memorial lawns", "Rashtrapati Bhavan Mughal gardens (seasonal)"],
            "afternoon": ["Red Fort light & sound heritage grounds", "Chandni Chowk electric rickshaw tour", "Paranthe Wali Gali traditional lunch"],
            "evening": ["Waste to Wonder theme park", "Delhi Haat handicrafts & regional food stalls", "Kulfi falooda at Giani's"],
        },
    },
    "bengaluru": {
        "peaceful": {
            "morning": ["Cubbon Park green bamboo avenue walk", "Lalbagh Botanical Garden glass house sunrise", "Traditional filter coffee at Mavalli Tiffin Room (MTR)"],
            "afternoon": ["National Gallery of Modern Art (NGMA)", "Ranga Shankara theater bookstore cafe", "Quiet boutique browsing in Lavelle Road"],
            "evening": ["Sankey Tank lakefront promenade", "Artisan sourdough pizza in Indiranagar", "Live jazz or acoustic session"],
        },
        "party": {
            "morning": ["Late brunch on 100ft Road Indiranagar", "Church Street bookshops and cafes", "Brewery crawl preparation"],
            "afternoon": ["Koramangala startup-vibe gastro-pubs", "Commercial Street shopping", "Arcade & board game cafe"],
            "evening": ["Toit / Arbor Brewing Company craft beers", "Indiranagar rooftop cocktail bars", "Late-night Empire chicken kebab run"],
        },
        "devotional": {
            "morning": ["Bull Temple (Nandi Temple) Basavanagudi", "Dodda Ganapathi Temple darshan", "Traditional south Indian breakfast at Vidyarthi Bhavan"],
            "afternoon": ["ISKCON Temple Hare Krishna Hill Rajajinagar", "Art of Living Ashram Kanakapura peaceful gardens", "Gavi Gangadhareshwara cave temple"],
            "evening": ["Shivoham Shiva Temple 65ft statue darshan", "Simple satvik dosas at CTR Malleshwaram", "Early restful sleep"],
        },
        "family": {
            "morning": ["Bannerghatta Biological Park safari & butterfly park", "Visvesvaraya Industrial & Technological Museum interactive demos", "Jawaharlal Nehru Planetarium show"],
            "afternoon": ["Bangalore Palace royal carriage tour", "Lalbagh botanical boat ride", "Cubbon Park toy train ride"],
            "evening": ["Ulsoor Lake boating", "Family dinner at Vidyarthi Bhavan or Nagarjuna Andhra meals", "Corner House Death by Chocolate ice cream"],
        },
    },
    "mumbai": {
        "peaceful": {
            "morning": ["Marine Drive queen's necklace sunrise walk", "Hanging Gardens & Kamala Nehru Park", "Kala Ghoda art district breakfast"],
            "afternoon": ["Jehangir Art Gallery & Chhatrapati Shivaji Museum", "Quiet heritage walk through Ballard Estate", "Sea-facing lunch at Nariman Point"],
            "evening": ["Bandra Bandstand sunset over Arabian Sea", "Mount Mary steps quiet viewpoint", "Calm dinner at a heritage Irani cafe"],
        },
        "party": {
            "morning": ["Late brunch at a trendy Bandra cafe", "Street shopping at Colaba Causeway", "Third-wave coffee tasting in Khar"],
            "afternoon": ["Bandra-Worli Sea Link scenic drive", "Juhu beachfront cafe circuit", "Sunset drinks at Bandra Fort"],
            "evening": ["Lower Parel mill compound nightclubs & bars", "Bandra cocktail lounges", "Late-night pav bhaji at Sardar Refreshments or Bade Miya"],
        },
        "devotional": {
            "morning": ["Siddhivinayak Temple early morning aarti", "Mahalaxmi Temple sea-breeze darshan", "Haji Ali Dargah causeway walk"],
            "afternoon": ["Babulnath Temple Shiva darshan", "Girgaon Chowpatty relaxed beach walk", "Traditional Gujarati thali lunch at Shree Thaker Bhojanalay"],
            "evening": ["ISCKON Juhu temple kirtan & aarti", "Marine Drive spiritual contemplation", "Simple satvik dinner"],
        },
        "family": {
            "morning": ["Gateway of India & Elephanta Caves ferry cruise", "Taj Mahal Palace hotel photo stop", "Colaba heritage stroll"],
            "afternoon": ["Nehru Science Centre interactive science exhibits", "Taraporewala Aquarium marine exhibits", "Girgaon Chowpatty kulfi & chaat"],
            "evening": ["Marine Drive open breeze promenade", "Juhu Beach horse rides & street delicacies", "Classic family dinner at Britannia & Co."],
        },
    },
    "kolkata": {
        "peaceful": {
            "morning": ["Victoria Memorial marble gardens dawn walk", "Princep Ghat riverfront sunrise by the Hooghly", "Classic morning tea in clay bhar"],
            "afternoon": ["Indian Museum historical corridors", "College Street Boi Para (largest second-hand book market)", "Slow lunch at Indian Coffee House"],
            "evening": ["Heritage wooden tram ride through Maidan", "Rabindra Sarobar lake serene sunset", "Flurys nostalgic tea & pastries on Park Street"],
        },
        "party": {
            "morning": ["Late breakfast on Park Street", "Street food hopping around New Market", "Art & cafe crawl in Southern Avenue"],
            "afternoon": ["South City Mall entertainment circuit", "Boutique browsing in Hindustan Park", "Riverside cafe at Outram Ghat"],
            "evening": ["Someplace Else iconic live British pub music", "Park Street / Camac Street lounges", "Late-night Arsalan mutton biryani & rolls"],
        },
        "devotional": {
            "morning": ["Dakshineswar Kali Temple early riverfront darshan", "Belur Math ferry crossing & Ramakrishna Mission meditation", "Kalighat Kali Temple visit"],
            "afternoon": ["Satvik Bengali vegetarian thali", "St. Paul's Cathedral Gothic architecture peace", "Birla Mandir white marble sanctuary"],
            "evening": ["Ganga aarti at Princep Ghat / Babughat", "Thanthania Kalibari evening lamp lighting", "Sandesh and Mishti Doi dessert feast"],
        },
        "family": {
            "morning": ["Science City space theater & evolution park", "Alipore Zoological Gardens walk", "Victoria Memorial hall museum"],
            "afternoon": ["Howrah Bridge iconic walk & ferry crossing", "Birla Planetarium sky show", "Kolkata kathi roll lunch at Nizam's"],
            "evening": ["Eco Park musical fountain & replicas of Seven Wonders", "Boating on Eco Park lake", "Family dinner at Peter Cat for Chelo Kebabs"],
        },
    },
    "varanasi": {
        "peaceful": {
            "morning": ["Sunrise wooden boat ride on the sacred Ganga", "Assi Ghat morning meditation & Subah-e-Banaras", "Quiet cafe breakfast overlooking the river"],
            "afternoon": ["Sarnath Deer Park & Dhamek Stupa peace", "Traditional Banarasi silk handloom weaving workshop", "Slow herbal tea break at riverfront terraces"],
            "evening": ["Meditative ghat sitting at Chet Singh Ghat", "Classical sitar/shehnai chamber music recital", "Simple sattvic thali with fresh river breeze"],
        },
        "party": {
            "morning": ["Piping hot kachori jalebi breakfast at Ram Bhandar", "Street photography tour through labyrinthine old lanes", "Ghat cafe hopping"],
            "afternoon": ["Sarnath historical excursion", "Pottery & wood-carving artisan workshops", "Roof-terrace cafe hangout near Dashashwamedh"],
            "evening": ["Vibrant evening ghat crowds and boat parades", "Rooftop dinner overlooking lit riverside palaces", "Banarasi paan tasting & night ghat walk"],
        },
        "devotional": {
            "morning": ["Kashi Vishwanath Corridor golden temple darshan", "Annapurna Temple & Vishalakshi Shaktipeeth", "Holy dip and prayers along the sacred ghats"],
            "afternoon": ["Sarnath Buddhist pilgrimage circuit", "Tulsi Manas Mandir & Sankat Mochan Hanuman Temple", "Prasad and lassi tasting at Blue Lassi"],
            "evening": ["World-famous Dashashwamedh Ghat Grand Ganga Aarti", "Floating oil-lamp diyas on the river", "Soulful bhajan and peaceful night rest"],
        },
        "family": {
            "morning": ["Family morning boat ride from Assi to Manikarnika", "Kashi Vishwanath corridor easy walkway", "Traditional Varanasi malaiyo sweet tasting"],
            "afternoon": ["Sarnath Archaeological Museum & Ashoka Pillar", "Banarasi silk saree shopping for family", "Banaras Hindu University (BHU) lush campus drive"],
            "evening": ["Private family boat view of the evening Ganga Aarti", "Chaat feast at Kashi Chaat Bhandar (Tamatar Chaat)", "Return to hotel"],
        },
    },
    "agra": {
        "peaceful": {
            "morning": ["Mehtab Bagh sunrise view of Taj Mahal across river Yamuna", "Taj Nature Walk peaceful birding trail", "Early morning quiet chai by the gardens"],
            "afternoon": ["Tomb of I'timad-ud-Daulah (Baby Taj) marble carvings", "Akbar's Tomb at Sikandra deer park", "Courtyard lunch at a heritage boutique stay"],
            "evening": ["Yamuna riverbank twilight reflections", "Mughal miniature painting gallery visit", "Rooftop candlelit dinner with unobstructed Taj view"],
        },
        "party": {
            "morning": ["Bedmi poori & spicy aloo jhol breakfast in old city", "Fatehabad Road cafe hopping", "Kinari Bazaar jewelry and craft browsing"],
            "afternoon": ["Agra Fort red sandstone ramparts exploration", "Leather and marble artisan craft workshops", "Modern shopping arcade on Fatehabad road"],
            "evening": ["Rooftop cocktail lounges overlooking lit Taj silhouettes", "Mughlai kebab & tandoor grill dinner", "Panchi Petha tasting expedition"],
        },
        "devotional": {
            "morning": ["Guru Ka Taal historic Sikh Gurudwara morning prayers", "Mankameshwar Temple ancient Shiva darshan", "Early prayer walk near Taj complex"],
            "afternoon": ["Jama Masjid Agra 17th century Mughal mosque peace", "Balkeshwar Temple on Yamuna bank", "Simple satvik vegetarian meal"],
            "evening": ["Peaceful riverbank evening prayers", "Dargah of Sheikh Salim Chishti (at nearby Fatehpur Sikri)", "Early dinner and rest"],
        },
        "family": {
            "morning": ["Taj Mahal monument of love sunrise guided tour", "Diana seat classic family photo stop", "Breakfast at Taj East Gate cafes"],
            "afternoon": ["Agra Fort Jahangiri Mahal & Sheesh Mahal exploration", "Panchi Petha store factory visit & tasting", "Fatehpur Sikri royal complex day trip"],
            "evening": ["Mohabbat the Taj live theatrical musical drama", "Family Mughal feast with Shahi Tukda dessert", "Souvenir marble inlay craft shopping"],
        },
    },
    "udaipur": {
        "peaceful": {
            "morning": ["Lake Pichola silent sunrise boat cruise to Jag Mandir", "Saheliyon-ki-Bari ornamental lotus garden walk", "Morning tea at Ambrai Ghat marble steps"],
            "afternoon": ["City Palace private royal courtyards and crystal gallery", "Ahar Cenotaphs ancient marble memorials", "Quiet boutique rooftop cafe in Lal Ghat"],
            "evening": ["Fateh Sagar lake sunset drive & lakeside walk", "Bagore Ki Haveli Dharohar cultural folk performance", "Candlelit lakeside Mewari dinner"],
        },
        "party": {
            "morning": ["Brunch with palace views at Gangaur Ghat", "Vintage car museum collection tour", "Old city alleyway scooter ride"],
            "afternoon": ["Monsoon Palace (Sajjangarh) hilltop drive & panorama", "Ziplining and adventure sports by the hills", "Boutique silver jewelry shopping"],
            "evening": ["Lakeside open-air cocktail terraces", "Live acoustic Rajasthani fusion music", "Late-night lakeside kulhad coffee at Fatehsagar"],
        },
        "devotional": {
            "morning": ["Jagdish Temple 1651 AD intricate stone carving darshan", "Bohra Ganesh Temple auspicious morning visit", "Lake Swaroop Sagar prayer walk"],
            "afternoon": ["Eklingji Temple ancient Mewar ruler shrine (22km)", "Nathdwara Shrinathji temple pilgrimage excursion", "Traditional satvik Rajasthani meal"],
            "evening": ["Karni Mata Temple ropeway cable car to hilltop temple", "Panoramic valley aarti and sunset", "Simple dal baati dinner and peaceful rest"],
        },
        "family": {
            "morning": ["City Palace complex royal weaponry & courtyards tour", "Lake Pichola boat cruise around Lake Palace", "Jag Mandir island exploration"],
            "afternoon": ["Vintage Classic Car Museum", "Saheliyon Ki Bari fountain play area for kids", "Gulab Bagh & Zoo mini train"],
            "evening": ["Bagore-Ki-Haveli Rajasthani puppet & folk dance show", "Family dinner at Ambrai or 1559 AD", "Shopping for handmade leather diaries and puppets"],
        },
    },
    "amritsar": {
        "peaceful": {
            "morning": ["Sri Harmandir Sahib (Golden Temple) Amrit Vela serene darshan", "Holy Sarovar parikrama peaceful meditation", "Guru Ka Langar spiritual community breakfast"],
            "afternoon": ["Ram Bagh gardens & Maharaja Ranjit Singh Museum", "Partition Museum quiet historical reflection", "Slow chai and reading near Town Hall"],
            "evening": ["Golden Temple illuminated night reflection over holy water", "Sukhasan sacred night ceremony viewing", "Simple soul-soothing langar dinner"],
        },
        "party": {
            "morning": ["Amritsari kulcha breakfast at Pehalwan / Kesar Da Dhaba", "Lawrence Road street food & shopping trail", "Heritage street photography"],
            "afternoon": ["Gobindgarh Fort martial arts & live dance spectacles", "Hall Bazaar traditional Phulkari embroidery shopping", "Lassi crawl at Gian Chand & Ahuja"],
            "evening": ["Wagah Border patriotic retreat ceremony with roaring crowds", "Makki di roti & sarson da saag feast at Bharawan Da Dhaba", "Late-night rabri jalebi treat"],
        },
        "devotional": {
            "morning": ["Golden Temple morning Gurbani Kirtan immersion", "Akal Takht supreme seat of Sikh authority visit", "Gurudwara Baba Deep Singh Ji darshan"],
            "afternoon": ["Durgiana Temple (Silver Temple) sacred complex", "Gurudwara Chheharta Sahib historic well visit", "Selfless voluntary Seva service in langar kitchen"],
            "evening": ["Rehras Sahib evening prayer at Golden Temple", "Lighting butter lamps around the holy sarovar", "Peaceful spiritual rest"],
        },
        "family": {
            "morning": ["Golden Temple peaceful family visit & holy parikrama", "Community langar meal experience together", "Jallianwala Bagh national memorial & Amar Jawan flame"],
            "afternoon": ["Partition Museum interactive audio-visual galleries", "Heritage Street pedestrian walk", "Crispy hot Amritsari fish / paneer kulcha lunch"],
            "evening": ["High-energy Wagah Border retreat ceremony with military drills", "Gobindgarh Fort 7D show and light spectacles", "Family dinner at Kesar Da Dhaba"],
        },
    },
    "hyderabad": {
        "peaceful": {
            "morning": ["KBR National Park morning forest trail", "Qutb Shahi Tombs restored Deccan pavilions walk", "Morning Irani chai with Osmania biscuits"],
            "afternoon": ["Chowmahalla Palace tranquil Mughal-Persian courtyards", "State Gallery of Art in Madhapur", "Quiet lakeside lunch at Durgam Cheruvu"],
            "evening": ["Hussain Sagar lakefront breeze walk", "Lumbini Park musical water fountain", "Royal Hyderabadi dinner in a calm heritage setting"],
        },
        "party": {
            "morning": ["Late breakfast in Jubilee Hills / Banjara Hills", "Boutique fashion shopping in Road No. 36", "Specialty coffee tasting"],
            "afternoon": ["Durgam Cheruvu cable-stayed bridge viewpoint", "Inorbit Mall entertainment and arcade", "Drive through high-tech Hitec City"],
            "evening": ["Jubilee Hills microbreweries & rooftop lounges", "Live Sufi / indie music gigs", "Midnight biryani run at Bawarchi or Paradise"],
        },
        "devotional": {
            "morning": ["Birla Mandir white Rajasthani marble hilltop darshan", "Chilkur Balaji (Visa Balaji) historic temple visit", "Early morning prayer along Hussain Sagar"],
            "afternoon": ["Mecca Masjid historic Grand Mosque serenity", "Sri Jagannath Temple Banjara Hills Odisha-style architecture", "Vegetarian Telugu bhojanam lunch"],
            "evening": ["Katta Maisamma Temple visit", "Hussain Sagar sunset contemplation by Buddha statue", "Simple dinner and early rest"],
        },
        "family": {
            "morning": ["Golconda Fort acoustic whisper gallery and sound architecture", "Charminar climb & panoramic view of old city", "Laad Bazaar colorful lac bangle shopping"],
            "afternoon": ["Salar Jung Museum Veiled Rebecca and musical clock", "Nehru Zoological Park safari park for children", "Hyderabadi Dum Biryani family lunch"],
            "evening": ["Ramoji Film City entertainment sets (or Hussain Sagar speed boat)", "Laser light show at Lumbini Park", "Dessert with Karachi Bakery fruit biscuits & Qubani ka Meetha"],
        },
    },
    "chennai": {
        "peaceful": {
            "morning": ["Marina Beach sunrise ocean breeze stroll", "Theosophical Society banyan tree sanctuary in Adyar", "Traditional Mylapore filter coffee & idli"],
            "afternoon": ["DakshinaChitra living heritage village of South India", "National Art Gallery and Government Museum Egmore", "Boutique cafe in quiet Alwarpet"],
            "evening": ["Besant Nagar (Bessie) beach promenade walk", "Kalakshetra Foundation classical dance rehearsal", "Quiet coastal seafood dinner at ECR"],
        },
        "party": {
            "morning": ["Trendy brunch in Nungambakkam", "Pondy Bazaar and T. Nagar shopping excitement", "Specialty coffee stop in Anna Nagar"],
            "afternoon": ["Express Avenue gaming zone", "East Coast Road (ECR) beach resort hopping", "Sunset mocktails overlooking Bay of Bengal"],
            "evening": ["Nungambakkam & Alwarpet chic gastro-bars", "Live indie music at Bay 146", "Midnight biryani or dosas at Murugan Idli Shop"],
        },
        "devotional": {
            "morning": ["Kapaleeshwarar Temple 7th-century Dravidian gopuram darshan in Mylapore", "Parthasarathy Temple 8th-century Vaishnavite shrine in Triplicane", "San Thome Cathedral Basilica built over St. Thomas apostle tomb"],
            "afternoon": ["Ashtalakshmi Temple on the shore of Besant Nagar", "Satvik vegetarian lunch at Saravana Bhavan / Sangeetha", "Ramakrishna Math meditation hall in Mylapore"],
            "evening": ["Evening aarti and oil lamp lighting at Marundeeswarar Temple", "Peaceful seaside reflection at Thiruvanmiyur beach", "Traditional curd rice dinner and rest"],
        },
        "family": {
            "morning": ["Marina Beach light house climb and ocean panorama", "Government Museum children's section & bronze gallery", "Crispy ghee roast dosa breakfast"],
            "afternoon": ["Guindy National Park & Children's Park deer trail", "VGP Marine Kingdom underwater tunnel aquarium", "Mahabalipuram UNESCO shore temples excursion"],
            "evening": ["Panch Rathas and Krishna's Butter Ball photo stop", "Seaside dinner with fresh catch and coconut payasam", "Return along scenic ECR"],
        },
    },
    "kochi": {
        "peaceful": {
            "morning": ["Fort Kochi heritage walk to iconic Chinese Fishing Nets", "Jew Town antique market and spice warehouse walk", "Paradesi Synagogue 1568 AD historic quietude"],
            "afternoon": ["Mattancherry Dutch Palace mythology murals", "Kashi Art Cafe slow lunch with courtyard sculptures", "Ferry ride across Kochi harbor backwaters"],
            "evening": ["Sunset cruise along Marine Drive / harbor mouth", "Vembanad backwater house-boat day cruise", "Candlelit coastal dinner with Malabar parotta and stew"],
        },
        "party": {
            "morning": ["Artisan bakery brunch at Princess Street Fort Kochi", "Bicycle rental through colonial bungalows", "Coffee tasting at Pepper House waterfront"],
            "afternoon": ["Cherai Beach golden sands and wave jumping", "Lulu Mall shopping and bowling alley in Edappally", "Sunset mocktails at beach shacks"],
            "evening": ["Live acoustic / indie fusion shows at Fort Kochi cafes", "Seafood grill BBQ on the beach", "Late-night tender coconut shakes & falooda"],
        },
        "devotional": {
            "morning": ["Chottanikkara Bhagavathy Temple powerful morning prayers", "Ernakulathappan Shiva Temple darshan", "St. Francis Church oldest European church in India"],
            "afternoon": ["Santa Cruz Cathedral Basilica heritage Gothic interior", "Sree Poornathrayeesa Temple Tripunithura", "Traditional Kerala Sadhya feast served on banana leaf"],
            "evening": ["Malayattoor church hilltop pilgrim viewpoint (optional)", "Peaceful temple tank walking in Thrippunithura", "Simple light dinner and early rest"],
        },
        "family": {
            "morning": ["Chinese Fishing Nets hands-on fishing demonstration", "Fort Kochi beach stroll and Vasco da Gama square", "Breakfast with fresh appam and egg roast"],
            "afternoon": ["Kerala Kathakali Centre classical dance & makeup viewing", "Kalaripayattu ancient martial arts demonstration", "Mattancherry spice tasting and souvenir shopping"],
            "evening": ["Backwater sunset boat cruise with dolphin spotting", "Karimeen Pollichathu (pearl spot fish in banana leaf) dinner", "Marine Drive walkway ice creams"],
        },
    },
    "manali": {
        "peaceful": {
            "morning": ["Old Manali cedar deodar forest morning walk", "Jogini Waterfall scenic pine trail hike", "Hot mountain chai overlooking snow-capped peaks"],
            "afternoon": ["Naggar Castle historic wooden architecture tour", "Nicholas Roerich Art Gallery serene mountain gardens", "Quiet cafe terrace overlooking Beas river"],
            "evening": ["Solang Valley twilight peaceful atmosphere", "Stargazing under clear Himalayan night skies", "Traditional Siddu with hot ghee and walnut chutney"],
        },
        "party": {
            "morning": ["Late riverside breakfast at Old Manali bakeries", "Motorbike / scooter rental along Rohtang highway", "Shopping for funky woolens on Mall Road"],
            "afternoon": ["Solang Valley paragliding, ATV rides and zorbing", "River crossing and ziplining across foaming Beas river", "Cafe hopping through vibrant Old Manali"],
            "evening": ["Old Manali riverside cafes with live acoustic guitar & bonfires", "Wood-fired trout fish and mountain cider", "Late-night music sessions under the stars"],
        },
        "devotional": {
            "morning": ["Hadimba Devi Temple ancient 1553 AD pagoda wooden shrine", "Vashisht Temple natural hot sulfur springs bath & prayer", "Ghatotkach tree shrine blessing"],
            "afternoon": ["Himalayan Nyingmapa Buddhist Monastery prayer wheels", "Manu Temple in Old Manali dedicated to sage Manu", "Simple satvik vegetarian lunch"],
            "evening": ["Manikarnika / Gurudwara Manikaran Sahib day trip or local prayer", "Evening prayer bells at Vashisht village", "Quiet mountain dinner and deep restful sleep"],
        },
        "family": {
            "morning": ["Atal Tunnel drive to snow-filled Lahaul Valley Sissu waterfall", "Snow play, snowman making and sledging", "Hot Maggi and momos at snowy mountain viewpoints"],
            "afternoon": ["Solang Valley adventure park ropeway cable car", "Club House Manali indoor games, boating and roller skating", "Mall Road family walk and softy ice cream"],
            "evening": ["Hadimba Temple tranquil cedar woods walk", "Himachali Dham traditional family dinner", "Shopping for handmade Pashmina shawls and apple preserves"],
        },
    },
    "pondicherry": {
        "peaceful": {
            "morning": ["White Town French Quarter sunrise bicycle ride", "Promenade Beach morning sea-breeze walk", "Fresh croissants and baguettes at Baker Street"],
            "afternoon": ["Matrimandir viewing point & peaceful gardens in Auroville", "Auroville bamboo craft and organic farm tour", "Slow lunch at a quiet French garden bistro"],
            "evening": ["Goubert Avenue vehicle-free oceanfront evening stroll", "Sri Aurobindo Ashram flower-covered Samadhi quietude", "Wood-fired French-Creole pizza by candlelight"],
        },
        "party": {
            "morning": ["Brunch in vibrant Rue Suffren cafes", "Surfing lessons at Serenity Beach", "Shopping for bohemian linen and handmade soaps"],
            "afternoon": ["Paradise Beach boat ride and beach sports", "Scooter ride to bohemian Auroville cafes", "Sunset cocktails overlooking the bay"],
            "evening": ["Rooftop lounges on Goubert Avenue", "Live French and Tamil indie fusion music", "Late-night gelato and beachside walks"],
        },
        "devotional": {
            "morning": ["Sri Aurobindo Ashram morning silent meditation", "Manakula Vinayagar Temple golden chariot & elephant blessings", "Sacred Heart Basilica French Gothic architecture prayers"],
            "afternoon": ["Matrimandir inner meditation chamber in Auroville", "Vedapureeswarar ancient Shiva Temple", "Simple satvik meal at Ashram dining hall"],
            "evening": ["Immaculate Conception Cathedral twilight peace", "Promenade beach spiritual contemplation", "Early dinner and peaceful sleep"],
        },
        "family": {
            "morning": ["Chunnambar Boat House ferry ride to Paradise Beach", "Safe shallow beach swimming and sandcastles", "French pastry breakfast in White Town"],
            "afternoon": ["Pondicherry Botanical Garden toy train & fossil park", "French heritage walking tour with yellow colonial villas", "Auroville visitor center interactive science exhibits"],
            "evening": ["Promenade Beach open vehicle-free evening stroll", "Carousels and street entertainment near Gandhi statue", "Family dinner at Le Cafe directly facing the waves"],
        },
    },
    "rishikesh": {
        "peaceful": {
            "morning": ["Ganga-side yoga and pranayama at sunrise", "The Beatles Ashram (Chaurasi Kutia) graffiti and forest walk", "Lakshman Jhula suspension bridge stroll"],
            "afternoon": ["Quiet cafe with mountain and river panoramic views", "Parmarth Niketan lush gardens and reading spaces", "Slow riverbank pebble meditation"],
            "evening": ["Triveni Ghat spiritual aarti away from the biggest crowds", "Organic Ayurvedic dinner at Tapovan", "Early sleep with sound of flowing Ganga"],
        },
        "party": {
            "morning": ["Riverside cafe brunch in Tapovan", "Bungee jumping and giant swing briefing in Mohanchatti", "Cliff jumping into emerald Ganga waters"],
            "afternoon": ["White water river rafting through Grade III rapids", "Scooter ride to Neer Garh waterfalls", "Sunset rooftop hangout with backpacker crowds"],
            "evening": ["Live-music acoustic cafes in Tapovan", "Riverside bonfire and stargazing campsite", "Late-night wood-fired sourdough pizzas"],
        },
        "devotional": {
            "morning": ["Holy dip in the clean upper Ganga waters", "Trayambakeshwar 13-story Temple at Lakshman Jhula", "Parmarth Niketan morning prayers and kirtan"],
            "afternoon": ["Vashistha Cave ancient deep meditation cave on Ganga bank", "Sivananda Ashram spiritual discourses", "Traditional satvik thali meal"],
            "evening": ["Parmarth Niketan Grand Ganga Aarti with fire lamps", "Floating flower diyas on the sacred current", "Soul-soothing evening chants and restful sleep"],
        },
        "family": {
            "morning": ["Easy beginner family rafting or gentle float", "Ram Jhula & Lakshman Jhula pedestrian walk", "Chotiwala famous traditional vegetarian breakfast"],
            "afternoon": ["The Beatles Ashram peaceful forest walk", "Neer Garh waterfall easy foot trail", "Ganga beach sand play and family photos"],
            "evening": ["Triveni Ghat Maha Aarti with ceremonial conch blowing", "Family North Indian dinner", "Shopping for rudraksha, brass bells and herbal teas"],
        },
    },
    "bhubaneswar": {
        "peaceful": {
            "morning": ["Dhauli Giri Shanti Stupa early morning Buddhist peace", "Ekamra Kanan botanical lake and rose gardens", "Traditional Odia breakfast with hot chhena gaja and poda"],
            "afternoon": ["Odisha State Museum rich palm-leaf manuscript gallery", "Kala Bhoomi Odisha Crafts Museum village pavilions", "Quiet artisan cafe in Nayapalli"],
            "evening": ["Bindu Sagar sacred lakefront evening breeze", "Rajarani Temple 11th-century erotic temple carvings", "Authentic Odia dalma and rice thali"],
        },
        "party": {
            "morning": ["Late brunch in Chandrasekharpur (CS Pur) cafe district", "Patia IT corridor specialty coffee crawl", "Street fashion shopping at Esplanade One Mall"],
            "afternoon": ["Derang water reservoir day outing", "Gaming arcade & laser tag in Saheed Nagar", "Drive down Puri-Konark Marine Drive highway"],
            "evening": ["Chandrasekharpur trendy gastro-pubs and live breweries", "Bhubaneswar food street khau gali chaat and momos", "Late-night rabdi kulfi in Master Canteen"],
        },
        "devotional": {
            "morning": ["Lingaraj Temple 11th-century majestic Kalinga architecture darshan", "Ananta Vasudeva Temple vegetarian Mahaprasad preparation view", "Mukteshwara Temple gem of Odia stone architecture"],
            "afternoon": ["Day excursion to Puri Jagannath Temple & Anandabazar", "Konark Sun Temple 13th-century stone chariot marvel", "Puri beach sacred dip and evening darshan"],
            "evening": ["Dhauli Peace Pagoda illuminated evening prayers", "Ram Mandir Janpath aarti", "Chhena Poda baked cottage cheese dessert and rest"],
        },
        "family": {
            "morning": ["Nandankanan Zoological Park white tiger safari & ropeway", "Botanical garden toy train and deer park", "Bara and ghoogni local breakfast"],
            "afternoon": ["Udayagiri & Khandagiri ancient rock-cut caves of King Kharavela", "Regional Science Centre interactive planetarium", "Kala Bhoomi handicraft live weaving for kids"],
            "evening": ["Konark Sun Temple Light & Sound laser show", "Family dinner with fresh prawn curry and Dalma", "Shopping for authentic Pattachitra paintings & silver filigree"],
        },
    },
    "pune": {
        "peaceful": {
            "morning": ["Osho Teerth Park zen landscaped stream walk", "Vetal Tekdi hilltop sunrise trail overlooking Pune", "Irani bun maska and chai at Cafe Goodluck"],
            "afternoon": ["Aga Khan Palace Mahatma Gandhi memorial and gardens", "Raja Dinkar Kelkar Museum 20,000 artifact collection", "Quiet garden cafe in Koregaon Park"],
            "evening": ["Shaniwar Wada historic Peshwa ramparts evening walk", "Saras Baug sunset lake and Ganesh temple", "Authentic Maharashtrian thali at Sukanta or Shreyas"],
        },
        "party": {
            "morning": ["Koregaon Park (KP) trendy brunch and smoothie bowls", "Boutique shopping along North Main Road", "Third-wave coffee roasters in Kalyani Nagar"],
            "afternoon": ["Balewadi High Street entertainment and shopping strip", "FC Road youth shopping and street snacks", "Lonavala / Mulshi dam scenic drive"],
            "evening": ["Koregaon Park microbreweries (Doolally, Effingut)", "Balewadi High Street nightlife", "Midnight bhurji pav at Station road"],
        },
        "devotional": {
            "morning": ["Shrimant Dagdusheth Halwai Ganpati Temple grand aarti", "Chaturshringi Hill Temple 90-step morning climb", "Traditional misal pav breakfast at Katakirr"],
            "afternoon": ["Alandi Saint Dnyaneshwar Samadhi sacred pilgrimage drive", "Dehu Saint Tukaram birthplace and temple on Indrayani river", "Simple satvik Maharashtrian meal"],
            "evening": ["Parvati Hill sunset temple complex overlooking entire city", "Quiet prayer time at Omkareshwar Shiva Temple", "Pithla Bhakri and thecha dinner, early rest"],
        },
        "family": {
            "morning": ["Sinhagad Fort historic trek or drive with panoramic views", "Hot Kanda Bhajji, pitla bhakri and matka dahi on fort summit", "Breakfast at Khadakwasla lake promenade"],
            "afternoon": ["Rajiv Gandhi Zoological Park and snake park Katraj", "Shaniwar Wada sound and light show", "Chitale Bandhu Bakarwadi shopping in Deccan"],
            "evening": ["Pu La Deshpande Japanese Friendship Garden walk", "Family dinner at Vaishali on FC Road", "Mango Mastani ice-cream shake at Sujata Mastani"],
        },
    },
}


FALLBACK_PROFILES = {
    "peaceful": {
        "morning": ["Lakeside or historic botanical garden morning walk", "Quiet heritage quarter with local architecture", "Slow artisan breakfast in a calm neighborhood cafe"],
        "afternoon": ["Regional arts & craft museum exploration", "Scenic hilltop or riverside lookout with panorama", "Long relaxed lunch with authentic local flavors"],
        "evening": ["Sunset point with panoramic city or horizon view", "Peaceful candlelit regional dinner", "Slow evening promenade and early restful night"],
    },
    "party": {
        "morning": ["Late breakfast and specialty coffee in the creative district", "Photogenic city alleys and boutique souvenir hunting", "Street fashion and craft market crawl"],
        "afternoon": ["Popular youth hangout and outdoor recreation stop", "Adventure activity, cable car, or waterfront sports", "Cafe and lounge hopping with music"],
        "evening": ["Vibrant evening nightlife and live-entertainment street", "Rooftop lounge with skyline views and signature drinks", "Late-night regional street food trail"],
    },
    "devotional": {
        "morning": ["Primary historic temple or sacred shrine morning darshan", "Prayer, meditation and sacred tank parikrama", "Traditional temple-precinct morning breakfast"],
        "afternoon": ["Satvik vegetarian regional feast", "Second heritage spiritual site or monastic meditation center", "Cultural storytelling and spiritual bookstore visit"],
        "evening": ["Grand evening aarti with holy lamps and devotional music", "Sacred riverfront or temple lamp lighting", "Soul-soothing light dinner and restful sleep"],
    },
    "family": {
        "morning": ["Signature marquee attraction with comfortable accessibility", "Family breakfast with local specialties", "Panoramic landmark photo stop"],
        "afternoon": ["Science museum, zoo, or historic palace grounds", "Relaxed family lunch at a trusted regional dining room", "Local sweet shop and handicraft market exploration"],
        "evening": ["Public pedestrian promenade, garden or amusement park", "Family dinner with shared regional thali dishes", "Local dessert stop and hotel return"],
    },
}


PROFILE_LABELS = {
    "peaceful": "calm and restorative",
    "party": "social and energetic",
    "devotional": "spiritual and devotional",
    "family": "comfortable and family-friendly",
}


DESTINATION_META = {
    "goa": {
        "stay_area": "Ashwem, Morjim, or Panaji for calmer trips; Anjuna, Vagator, or Candolim for vibrant nightlife",
        "signature_food": "Fresh Goan fish thali, bebinca, poi bread sandwiches, and beach-shack butter garlic prawns",
        "mobility_tip": "Rent a scooter or pre-book cabs via GoaMiles; distances across North and South Goa are longer than they look",
    },
    "jaipur": {
        "stay_area": "C-Scheme for polished dining & central access, Bani Park for boutique heritage havelis, or Amer Road for views",
        "signature_food": "Crispy pyaaz kachori, Dal Baati Churma, Makhaniya lassi, and Ker Sangri",
        "mobility_tip": "Start forts like Amer by 8:30 AM before tourist coaches and midday heat arrive; Uber/Ola and auto-rickshaws are plentiful",
    },
    "delhi": {
        "stay_area": "South Delhi (Hauz Khas, Greater Kailash) for green lanes and cafes, or Central Delhi near Connaught Place for transit",
        "signature_food": "Chole Bhature at Sita Ram, butter chicken at Pandara Road, Old Delhi parathas, and Daulat ki Chaat",
        "mobility_tip": "Use the Delhi Metro (clean, fast, air-conditioned) to bypass road congestion across Old Delhi, Central and South Delhi",
    },
    "bengaluru": {
        "stay_area": "Indiranagar or Koramangala for world-class food & breweries; MG Road/CBD for convenient metro access",
        "signature_food": "Crispy Benne Masala Dosa at Vidyarthi Bhavan/CTR, filter coffee, and craft beers at local microbreweries",
        "mobility_tip": "Rely on Namma Metro where possible, and avoid cross-city cab commutes between 5:30 PM and 8:30 PM peak rush",
    },
    "mumbai": {
        "stay_area": "Colaba or Fort for colonial architecture and sea views; Bandra for trendy cafes and nightlife; Juhu for coastal air",
        "signature_food": "Vada pav at Shivaji Park, Bombay duck, Irani cafe bun maska & chai, and Pav Bhaji at Juhu Beach",
        "mobility_tip": "Group nearby neighborhoods together; taking the Western / Central local trains during non-peak hours saves huge travel time",
    },
    "kolkata": {
        "stay_area": "Park Street / Camac Street for central nightlife and shopping; Ballygunge or Southern Avenue for leafy heritage charm",
        "signature_food": "Kolkata mutton biryani with potato & egg, Nizam's kathi rolls, Rasgulla, and Mishti Doi from Balaram Mullick",
        "mobility_tip": "Take the Kolkata Metro and scenic yellow ambassador taxis or app cabs; enjoy a heritage wooden tram ride across the Maidan",
    },
    "varanasi": {
        "stay_area": "Assi Ghat for peaceful boutique stays; Dashashwamedh Ghat for direct immersion; Cantonment for five-star hotels",
        "signature_food": "Kachori Sabzi at Ram Bhandar, Tamatar Chaat at Kashi Chaat, Blue Lassi, and fresh Banarasi Paan",
        "mobility_tip": "Walk the ancient pedestrian alleyways (galis); no cars or autos can enter the inner riverside labyrinth",
    },
    "agra": {
        "stay_area": "Fatehabad Road or Taj East Gate corridor for quick walking access to the Taj Mahal entrance gates",
        "signature_food": "Petha in angoori/kesar flavors from Panchi Petha, spicy Bedmi Poori with aloo jhol, and Mughlai biryani",
        "mobility_tip": "The Taj Mahal is closed on Fridays; hire authorized battery-operated eco-rickshaws around the Taj protection perimeter",
    },
    "udaipur": {
        "stay_area": "Lal Ghat or Chandpole for lakefront palace views; Fatehsagar Lake for quieter resorts with Aravalli mountain views",
        "signature_food": "Mewari Dal Baati Churma, fiery Laal Maas, Ker Sangri, and kulhad coffee at Fatehsagar lakefront",
        "mobility_tip": "Old City alleys are narrow — walk or use small auto-rickshaws; boat rides are best timed 45 minutes before sunset",
    },
    "amritsar": {
        "stay_area": "Within 500 meters of the Golden Temple heritage corridor for 24/7 access, or Ranjit Avenue for modern upscale hotels",
        "signature_food": "Crispy stuffed Amritsari Kulcha with chole, creamy lassi at Ahuja/Gian Chand, and Kesar Da Dhaba Mah Ki Dal",
        "mobility_tip": "Leave by 2:30 PM for the Wagah Border retreat ceremony to secure good stadium seating before 4:30 PM gates close",
    },
    "hyderabad": {
        "stay_area": "Banjara Hills or Jubilee Hills for upscale dining & shopping; Hitec City for business; Abids for old-city heritage",
        "signature_food": "Hyderabadi Dum Biryani, Irani Chai with Osmania biscuits, Mirchi Ka Salan, and Double Ka Meetha",
        "mobility_tip": "Use Hyderabad Metro for north-south transit, and take auto-rickshaws or app cabs when exploring Charminar and Golconda Fort",
    },
    "chennai": {
        "stay_area": "Mylapore or Alwarpet for vibrant culture, temples, and filter coffee; East Coast Road (ECR) for beach resorts",
        "signature_food": "Mylapore filter coffee, ghee roast paper dosa, Chettinad chicken/mushroom curry, and Murugan idli",
        "mobility_tip": "The Chennai Metro connects Chennai Central, Chennai Egmore, Airport, and Anna Nagar seamlessly; use autos for Mylapore streets",
    },
    "kochi": {
        "stay_area": "Fort Kochi for walking access to art cafes and colonial heritage; Marari / Alleppey for serene backwater houseboats",
        "signature_food": "Kerala Sadhya on banana leaf, Appam with vegetable/chicken stew, and Karimeen Pollichathu (pearl spot fish)",
        "mobility_tip": "The public Ro-Ro harbor ferries between Fort Kochi, Vypeen, and Ernakulam cost under ₹10 and beat road traffic completely",
    },
    "manali": {
        "stay_area": "Old Manali or Log Huts area for serene cedar forest views; Mall Road for immediate transit convenience",
        "signature_food": "Fresh Himalayan river trout fish, steaming Siddu with ghee, hot pahadi Maggi, and apple crumble pie",
        "mobility_tip": "Book Atal Tunnel & Rohtang Pass vehicle permits 24-48 hours in advance during high snow / summer seasons",
    },
    "pondicherry": {
        "stay_area": "White Town (French Quarter) for tree-lined cobblestone streets, colonial villas, and Promenade beach walking access",
        "signature_food": "French butter croissants at Baker Street, wood-fired sourdough pizzas, and Creole seafood bouillabaisse",
        "mobility_tip": "Rent a vintage bicycle or gearless scooter to explore White Town and Auroville at an easy, peaceful coastal pace",
    },
    "rishikesh": {
        "stay_area": "Tapovan for healthy cafes, yoga studios, and river views; Lakshman Jhula / Swarg Ashram for spiritual ashram immersion",
        "signature_food": "Riverside organic bowls, wood-fired pizzas, herbal teas, and satvik thalis at Chotiwala",
        "mobility_tip": "Avoid driving cars across the narrow bridges at peak hours; pedestrian walking and shared Vikram autos are best",
    },
    "bhubaneswar": {
        "stay_area": "Nayapalli or Saheed Nagar for comfortable city hotels; Marine Drive in nearby Puri for direct sea breeze access",
        "signature_food": "Warm Chhena Poda (baked cottage cheese dessert), Odia Dalma with rice, and Puri Jagannath Temple Khaja",
        "mobility_tip": "Bhubaneswar is well-planned with wide avenues (Mo Bus network is fantastic); Puri is a smooth 1-hour national highway drive",
    },
    "pune": {
        "stay_area": "Koregaon Park or Kalyani Nagar for lush green lanes and vibrant cafes; Shivaji Nagar for railway and bus connectivity",
        "signature_food": "Puneri spicy Misal Pav with farsan, Bun Maska with chai at Cafe Goodluck, and Bakarwadi from Chitale Bandhu",
        "mobility_tip": "Auto-rickshaws generally run on meter in Pune; avoid the Pune-Mumbai expressway junction during Friday evening rush",
    },
}
