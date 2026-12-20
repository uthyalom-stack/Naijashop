export type ImageRole = "hero" | "story" | "gallery" | "product" | "detail";

export type TemplateImage = {
  src: string;
  alt: string;
  role: ImageRole;
  title: string;
  source: string;
  license: string;
  artist: string;
};

export const TEMPLATE_IMAGE_SETS: Record<string, TemplateImage[]> = {
  "fashion": [
    { src: "/assets/industries/fashion/1.jpg", alt: "Afri Art Fashion Show Model at the 2023 event.jpg", role: "hero", title: "File:Afri Art Fashion Show Model at the 2023 event.jpg", source: "https://commons.wikimedia.org/wiki/File:Afri_Art_Fashion_Show_Model_at_the_2023_event.jpg", license: "CC BY-SA 4.0", artist: "Thehopemonger" },
    { src: "/assets/industries/fashion/2.jpg", alt: "Amandine nyfw runway model.jpg", role: "story", title: "File:Amandine nyfw runway model.jpg", source: "https://commons.wikimedia.org/wiki/File:Amandine_nyfw_runway_model.jpg", license: "CC BY-SA 4.0", artist: "NicolasT534" },
    { src: "/assets/industries/fashion/3.jpg", alt: "American model Renée Gunter modeling Haute Couture clothing on a fashion runway circa 1970s.jpg", role: "gallery", title: "File:American model Renée Gunter modeling Haute Couture clothing on a fashion runway circa 1970s.jpg", source: "https://commons.wikimedia.org/wiki/File:American_model_Ren%C3%A9e_Gunter_modeling_Haute_Couture_clothing_on_a_fashion_runway_circa_1970s.jpg", license: "CC BY 3.0", artist: "Renée Gunter" },
  ],
  "footwear": [
    { src: "/assets/industries/footwear/1.jpg", alt: "2023-07-15-Balenciaga-Arena.jpg", role: "hero", title: "File:2023-07-15-Balenciaga-Arena.jpg", source: "https://commons.wikimedia.org/wiki/File:2023-07-15-Balenciaga-Arena.jpg", license: "CC BY-SA 4.0", artist: "Mossmoon" },
    { src: "/assets/industries/footwear/2.jpg", alt: "2023-07-15-Balenciaga-High.jpg", role: "story", title: "File:2023-07-15-Balenciaga-High.jpg", source: "https://commons.wikimedia.org/wiki/File:2023-07-15-Balenciaga-High.jpg", license: "CC BY-SA 4.0", artist: "Mossmoon" },
    { src: "/assets/industries/footwear/3.jpg", alt: "2023-07-15-Balenciaga-Triple-S-1.jpg", role: "gallery", title: "File:2023-07-15-Balenciaga-Triple-S-1.jpg", source: "https://commons.wikimedia.org/wiki/File:2023-07-15-Balenciaga-Triple-S-1.jpg", license: "CC BY-SA 4.0", artist: "Mossmoon" },
  ],
  "beauty": [
    { src: "/assets/industries/beauty/1.jpg", alt: "Aesop Booragoon, 2026 (01).jpg", role: "hero", title: "File:Aesop Booragoon, 2026 (01).jpg", source: "https://commons.wikimedia.org/wiki/File:Aesop_Booragoon,_2026_(01).jpg", license: "CC BY-SA 4.0", artist: "Bahnfrend" },
    { src: "/assets/industries/beauty/2.jpg", alt: "Cucumber slices placed beside a green facial mask and a skincare applicator on a light pink background.jpg", role: "story", title: "File:Cucumber slices placed beside a green facial mask and a skincare applicator on a light pink background.jpg", source: "https://commons.wikimedia.org/wiki/File:Cucumber_slices_placed_beside_a_green_facial_mask_and_a_skincare_applicator_on_a_light_pink_background.jpg", license: "CC BY 2.0", artist: "Shixart1985" },
    { src: "/assets/industries/beauty/3.jpg", alt: "Interior view of modern beauty salon.jpg", role: "gallery", title: "File:Interior view of modern beauty salon.jpg", source: "https://commons.wikimedia.org/wiki/File:Interior_view_of_modern_beauty_salon.jpg", license: "CC BY 2.0", artist: "Shixart1985" },
  ],
  "food": [
    { src: "/assets/industries/food/1.jpg", alt: "Barramundi dish at Yeerongpilly Green Village restaurant, 2024.jpg", role: "hero", title: "File:Barramundi dish at Yeerongpilly Green Village restaurant, 2024.jpg", source: "https://commons.wikimedia.org/wiki/File:Barramundi_dish_at_Yeerongpilly_Green_Village_restaurant,_2024.jpg", license: "CC BY-SA 4.0", artist: "Kgbo" },
    { src: "/assets/industries/food/2.jpg", alt: "Chicken Quesadilla dish at Latin Bistro restaurant Summit NJ.JPG", role: "story", title: "File:Chicken Quesadilla dish at Latin Bistro restaurant Summit NJ.JPG", source: "https://commons.wikimedia.org/wiki/File:Chicken_Quesadilla_dish_at_Latin_Bistro_restaurant_Summit_NJ.JPG", license: "CC0", artist: "Tomwsulcer" },
    { src: "/assets/industries/food/3.jpg", alt: "Dinner at The Dish (15101492252).jpg", role: "gallery", title: "File:Dinner at The Dish (15101492252).jpg", source: "https://commons.wikimedia.org/wiki/File:Dinner_at_The_Dish_(15101492252).jpg", license: "CC BY-SA 2.0", artist: "Mack Male from Edmonton, AB, Canada" },
  ],
  "catering": [
    { src: "/assets/industries/catering/1.jpg", alt: "CFAY MWR Liberty Serves Free Thanksgiving Meals to Unaccompanied Sailors (8776172).jpg", role: "hero", title: "File:CFAY MWR Liberty Serves Free Thanksgiving Meals to Unaccompanied Sailors (8776172).jpg", source: "https://commons.wikimedia.org/wiki/File:CFAY_MWR_Liberty_Serves_Free_Thanksgiving_Meals_to_Unaccompanied_Sailors_(8776172).jpg", license: "Public domain", artist: "U.S. Navy photo by James Kimber" },
    { src: "/assets/industries/catering/2.jpg", alt: "DFC 2869 Colorful skewers of fresh tomatoes green peppers and marinated meat ready for the grill at a busy night market.jpg", role: "story", title: "File:DFC 2869 Colorful skewers of fresh tomatoes green peppers and marinated meat ready for the grill at a busy night market.jpg", source: "https://commons.wikimedia.org/wiki/File:DFC_2869_Colorful_skewers_of_fresh_tomatoes_green_peppers_and_marinated_meat_ready_for_the_grill_at_a_busy_night_market.jpg", license: "CC BY-SA 4.0", artist: "PattayaPatrol" },
    { src: "/assets/industries/catering/3.jpg", alt: "Swiss Chalet Buffet - DPLA - ab4c6c72876ca419b98fce48e3466b42.jpg", role: "gallery", title: "File:Swiss Chalet Buffet - DPLA - ab4c6c72876ca419b98fce48e3466b42.jpg", source: "https://commons.wikimedia.org/wiki/File:Swiss_Chalet_Buffet_-_DPLA_-_ab4c6c72876ca419b98fce48e3466b42.jpg", license: "Public domain", artist: "" },
  ],
  "hospitality": [
    { src: "/assets/industries/hospitality/1.jpg", alt: "APA Hotel bedroom equipped publications.JPG", role: "hero", title: "File:APA Hotel bedroom equipped publications.JPG", source: "https://commons.wikimedia.org/wiki/File:APA_Hotel_bedroom_equipped_publications.JPG", license: "Public domain", artist: "Abasaa" },
    { src: "/assets/industries/hospitality/2.jpg", alt: "A bedroom of the Grand Hotel Campo dei Fiori.jpg", role: "story", title: "File:A bedroom of the Grand Hotel Campo dei Fiori.jpg", source: "https://commons.wikimedia.org/wiki/File:A_bedroom_of_the_Grand_Hotel_Campo_dei_Fiori.jpg", license: "CC BY-SA 4.0", artist: "Julius Barclay" },
    { src: "/assets/industries/hospitality/3.jpg", alt: "Antigua Guatemala - Fine Hotel Bedroom.jpg", role: "gallery", title: "File:Antigua Guatemala - Fine Hotel Bedroom.jpg", source: "https://commons.wikimedia.org/wiki/File:Antigua_Guatemala_-_Fine_Hotel_Bedroom.jpg", license: "CC BY 2.0", artist: "jjmusgrove" },
  ],
  "property": [
    { src: "/assets/industries/property/1.jpg", alt: "Bookshelf, Living Room, Paul Schweiker House and Studio, Meacham Road, Schaumburg, IL.jpg", role: "hero", title: "File:Bookshelf, Living Room, Paul Schweiker House and Studio, Meacham Road, Schaumburg, IL.jpg", source: "https://commons.wikimedia.org/wiki/File:Bookshelf,_Living_Room,_Paul_Schweiker_House_and_Studio,_Meacham_Road,_Schaumburg,_IL.jpg", license: "CC BY-SA 2.0", artist: "w_lemay" },
    { src: "/assets/industries/property/2.jpg", alt: "Living Room, Paul Schweiker House and Studio, Meacham Road, Schaumburg, IL.jpg", role: "story", title: "File:Living Room, Paul Schweiker House and Studio, Meacham Road, Schaumburg, IL.jpg", source: "https://commons.wikimedia.org/wiki/File:Living_Room,_Paul_Schweiker_House_and_Studio,_Meacham_Road,_Schaumburg,_IL.jpg", license: "CC BY-SA 2.0", artist: "w_lemay" },
    { src: "/assets/industries/property/3.jpg", alt: "Living Room, Paul Schweiker House and Studio, Meacham Road, Schaumburg, IL - 54209382262.jpg", role: "gallery", title: "File:Living Room, Paul Schweiker House and Studio, Meacham Road, Schaumburg, IL - 54209382262.jpg", source: "https://commons.wikimedia.org/wiki/File:Living_Room,_Paul_Schweiker_House_and_Studio,_Meacham_Road,_Schaumburg,_IL_-_54209382262.jpg", license: "CC BY-SA 2.0", artist: "w_lemay" },
  ],
  "automotive": [
    { src: "/assets/industries/automotive/1.jpg", alt: "Bentley-Showroom-Dealership-Birmingham.JPG", role: "hero", title: "File:Bentley-Showroom-Dealership-Birmingham.JPG", source: "https://commons.wikimedia.org/wiki/File:Bentley-Showroom-Dealership-Birmingham.JPG", license: "CC BY-SA 4.0", artist: "Wandering Diode" },
    { src: "/assets/industries/automotive/2.jpg", alt: "Car Showroom - geograph.org.uk - 8092984.jpg", role: "story", title: "File:Car Showroom - geograph.org.uk - 8092984.jpg", source: "https://commons.wikimedia.org/wiki/File:Car_Showroom_-_geograph.org.uk_-_8092984.jpg", license: "CC BY-SA 2.0", artist: "Peter McDermott" },
    { src: "/assets/industries/automotive/3.jpg", alt: "Car dealership on Nithsdale Drive (B763), Glasgow (geograph 6971412).jpg", role: "gallery", title: "File:Car dealership on Nithsdale Drive (B763), Glasgow (geograph 6971412).jpg", source: "https://commons.wikimedia.org/wiki/File:Car_dealership_on_Nithsdale_Drive_(B763),_Glasgow_(geograph_6971412).jpg", license: "CC BY-SA 2.0", artist: "JThomas" },
  ],
  "logistics": [
    { src: "/assets/industries/logistics/1.jpg", alt: "Autodoc Logistics Warehouse in Stettin.jpg", role: "hero", title: "File:Autodoc Logistics Warehouse in Stettin.jpg", source: "https://commons.wikimedia.org/wiki/File:Autodoc_Logistics_Warehouse_in_Stettin.jpg", license: "CC BY-SA 4.0", artist: "Autodoc GmbH" },
    { src: "/assets/industries/logistics/2.jpg", alt: "BLG-Logistics-Gebäude 2008.jpg", role: "story", title: "File:BLG-Logistics-Gebäude 2008.jpg", source: "https://commons.wikimedia.org/wiki/File:BLG-Logistics-Geb%C3%A4ude_2008.jpg", license: "CC BY-SA 3.0", artist: "Punktional" },
    { src: "/assets/industries/logistics/3.jpg", alt: "Daiwa Logistics Tosu Logistics Center.jpg", role: "gallery", title: "File:Daiwa Logistics Tosu Logistics Center.jpg", source: "https://commons.wikimedia.org/wiki/File:Daiwa_Logistics_Tosu_Logistics_Center.jpg", license: "CC BY-SA 4.0", artist: "Peka" },
  ],
  "health": [
    { src: "/assets/industries/health/1.jpg", alt: "A dental chair in a dentist clinic in North Carolina, United States.jpg", role: "hero", title: "File:A dental chair in a dentist clinic in North Carolina, United States.jpg", source: "https://commons.wikimedia.org/wiki/File:A_dental_chair_in_a_dentist_clinic_in_North_Carolina,_United_States.jpg", license: "CC BY 4.0", artist: "Harrison Keely" },
    { src: "/assets/industries/health/2.jpg", alt: "A dental clinic at Ikoma.JPG", role: "story", title: "File:A dental clinic at Ikoma.JPG", source: "https://commons.wikimedia.org/wiki/File:A_dental_clinic_at_Ikoma.JPG", license: "CC0", artist: "Tokumeigakarinoaoshima" },
    { src: "/assets/industries/health/3.jpg", alt: "Aspen Dental clinic in Franklin, North Carolina.jpg", role: "gallery", title: "File:Aspen Dental clinic in Franklin, North Carolina.jpg", source: "https://commons.wikimedia.org/wiki/File:Aspen_Dental_clinic_in_Franklin,_North_Carolina.jpg", license: "CC BY 4.0", artist: "Harrison Keely" },
  ],
  "education": [
    { src: "/assets/industries/education/1.jpg", alt: "A classroom with students at the College of Medicine, FUASK.jpg", role: "hero", title: "File:A classroom with students at the College of Medicine, FUASK.jpg", source: "https://commons.wikimedia.org/wiki/File:A_classroom_with_students_at_the_College_of_Medicine,_FUASK.jpg", license: "CC BY-SA 4.0", artist: "Kambai Akau" },
    { src: "/assets/industries/education/2.jpg", alt: "Professor and students in a university classroom in Tennessee.jpg", role: "story", title: "File:Professor and students in a university classroom in Tennessee.jpg", source: "https://commons.wikimedia.org/wiki/File:Professor_and_students_in_a_university_classroom_in_Tennessee.jpg", license: "CC BY 4.0", artist: "Harrison Keely" },
    { src: "/assets/industries/education/3.jpg", alt: "Reading Wikipedia in the Classroom for Secondary School Students 02.jpg", role: "gallery", title: "File:Reading Wikipedia in the Classroom for Secondary School Students 02.jpg", source: "https://commons.wikimedia.org/wiki/File:Reading_Wikipedia_in_the_Classroom_for_Secondary_School_Students_02.jpg", license: "CC BY-SA 4.0", artist: "James Rhoda" },
  ],
  "home-trade": [
    { src: "/assets/industries/home-trade/1.jpg", alt: "2025 - free image of a building worker at a construction site - drilling rusty piles in the peat soil for the foundation. Construction photography Amsterdam city by Fons Heijnsbroek; free download urban photo, The Netherlands.tif", role: "hero", title: "File:2025 - free image of a building worker at a construction site - drilling rusty piles in the peat soil for the foundation. Construction photography Amsterdam city by Fons Heijnsbroek; free download urban photo, The Netherlands.tif", source: "https://commons.wikimedia.org/wiki/File:2025_-_free_image_of_a_building_worker_at_a_construction_site_-_drilling_rusty_piles_in_the_peat_soil_for_the_foundation._Construction_photography_Amsterdam_city_by_Fons_Heijnsbroek;_free_download_urban_photo,_The_Netherlands.tif", license: "CC0", artist: "Fons Heijnsbroek" },
    { src: "/assets/industries/home-trade/2.jpg", alt: "A break for the construction workers at the Rokin at the building site of the future metro station underground; free photo of Amsterdam streets by Fons Heijnsbroek, 2007.jpg", role: "story", title: "File:A break for the construction workers at the Rokin at the building site of the future metro station underground; free photo of Amsterdam streets by Fons Heijnsbroek, 2007.jpg", source: "https://commons.wikimedia.org/wiki/File:A_break_for_the_construction_workers_at_the_Rokin_at_the_building_site_of_the_future_metro_station_underground;_free_photo_of_Amsterdam_streets_by_Fons_Heijnsbroek,_2007.jpg", license: "CC0", artist: "Fons Heijnsbroek" },
    { src: "/assets/industries/home-trade/3.jpg", alt: "A construction worker died, yesterday, on this jobsite 2021 05 06 -a.jpg", role: "gallery", title: "File:A construction worker died, yesterday, on this jobsite 2021 05 06 -a.jpg", source: "https://commons.wikimedia.org/wiki/File:A_construction_worker_died,_yesterday,_on_this_jobsite_2021_05_06_-a.jpg", license: "Public domain", artist: "booledozer" },
  ],
  "electronics": [
    { src: "/assets/industries/electronics/1.jpg", alt: "Dell Latitude with Ubuntu.jpg", role: "hero", title: "File:Dell Latitude with Ubuntu.jpg", source: "https://commons.wikimedia.org/wiki/File:Dell_Latitude_with_Ubuntu.jpg", license: "CC BY-SA 4.0", artist: "No machine-readable author provided. MarkGallagher~commonswiki assumed (based on copyright claims)." },
    { src: "/assets/industries/electronics/2.jpg", alt: "Michał Frąckowiak - Computers.jpg", role: "story", title: "File:Michał Frąckowiak - Computers.jpg", source: "https://commons.wikimedia.org/wiki/File:Micha%C5%82_Fr%C4%85ckowiak_-_Computers.jpg", license: "CC BY-SA 2.0", artist: "Michał Frąckowiak" },
    { src: "/assets/industries/electronics/3.jpg", alt: "My view 090909,09 09 (3902571235).jpg", role: "gallery", title: "File:My view 090909,09 09 (3902571235).jpg", source: "https://commons.wikimedia.org/wiki/File:My_view_090909,09_09_(3902571235).jpg", license: "CC BY 2.0", artist: "Håkan Dahlström from Malmö, Sweden" },
  ],
  "real-estate": [
    { src: "/assets/industries/real-estate/1.jpg", alt: "Henry G. Haussauer House, Amherst, New York - 20200703.jpg", role: "hero", title: "File:Henry G. Haussauer House, Amherst, New York - 20200703.jpg", source: "https://commons.wikimedia.org/wiki/File:Henry_G._Haussauer_House,_Amherst,_New_York_-_20200703.jpg", license: "CC BY-SA 4.0", artist: "Andre Carrotflower" },
    { src: "/assets/industries/real-estate/2.jpg", alt: "House S by Minhwan Park 박민환 건축 S 주택.jpg", role: "story", title: "File:House S by Minhwan Park 박민환 건축 S 주택.jpg", source: "https://commons.wikimedia.org/wiki/File:House_S_by_Minhwan_Park_%EB%B0%95%EB%AF%BC%ED%99%98_%EA%B1%B4%EC%B6%95_S_%EC%A3%BC%ED%83%9D.jpg", license: "CC BY-SA 4.0", artist: "Gotopark" },
    { src: "/assets/industries/real-estate/3.jpg", alt: "Philip Johnson Glass House The House.jpg", role: "gallery", title: "File:Philip Johnson Glass House The House.jpg", source: "https://commons.wikimedia.org/wiki/File:Philip_Johnson_Glass_House_The_House.jpg", license: "CC BY-SA 4.0", artist: "A. Latina Brown" },
  ],
  "restaurant": [
    { src: "/assets/industries/restaurant/1.jpg", alt: "Caesar's restaurant interior 2019.jpg", role: "hero", title: "File:Caesar's restaurant interior 2019.jpg", source: "https://commons.wikimedia.org/wiki/File:Caesar%27s_restaurant_interior_2019.jpg", license: "CC BY-SA 4.0", artist: "Keizers" },
    { src: "/assets/industries/restaurant/2.jpg", alt: "Childs' Restaurant building interior (84200).jpg", role: "story", title: "File:Childs' Restaurant building interior (84200).jpg", source: "https://commons.wikimedia.org/wiki/File:Childs%27_Restaurant_building_interior_(84200).jpg", license: "CC BY-SA 4.0", artist: "Rhododendrites" },
    { src: "/assets/industries/restaurant/3.jpg", alt: "Empty restaurant interior HC08164.jpg", role: "gallery", title: "File:Empty restaurant interior HC08164.jpg", source: "https://commons.wikimedia.org/wiki/File:Empty_restaurant_interior_HC08164.jpg", license: "CC0", artist: "Community Archives" },
  ],
  "jewelry": [
    { src: "/assets/industries/jewelry/1.jpg", alt: "HK TKO 將軍澳 Tseung Kwan O PopCorn mall shop Tse Sui Luen Jewellery window display gold necklaces June 2022 Px3 01.jpg", role: "hero", title: "File:HK TKO 將軍澳 Tseung Kwan O PopCorn mall shop Tse Sui Luen Jewellery window display gold necklaces June 2022 Px3 01.jpg", source: "https://commons.wikimedia.org/wiki/File:HK_TKO_%E5%B0%87%E8%BB%8D%E6%BE%B3_Tseung_Kwan_O_PopCorn_mall_shop_Tse_Sui_Luen_Jewellery_window_display_gold_necklaces_June_2022_Px3_01.jpg", license: "CC BY-SA 4.0", artist: "Nadihauming Hong" },
    { src: "/assets/industries/jewelry/2.jpg", alt: "Indonesian gold jewellery.jpg", role: "story", title: "File:Indonesian gold jewellery.jpg", source: "https://commons.wikimedia.org/wiki/File:Indonesian_gold_jewellery.jpg", license: "CC BY-SA 4.0", artist: "ErikvanB" },
    { src: "/assets/industries/jewelry/3.jpg", alt: "Maison Tabbah Necklace with diamonds and pearls.jpg", role: "gallery", title: "File:Maison Tabbah Necklace with diamonds and pearls.jpg", source: "https://commons.wikimedia.org/wiki/File:Maison_Tabbah_Necklace_with_diamonds_and_pearls.jpg", license: "CC BY-SA 4.0", artist: "Goodmitzvah" },
  ],
  "hotel": [
    { src: "/assets/industries/hotel/1.jpg", alt: "Entrance lobby of Amantaka luxury Resort & Hotel at blue hour in Luang Prabang Laos.jpg", role: "hero", title: "File:Entrance lobby of Amantaka luxury Resort & Hotel at blue hour in Luang Prabang Laos.jpg", source: "https://commons.wikimedia.org/wiki/File:Entrance_lobby_of_Amantaka_luxury_Resort_%26_Hotel_at_blue_hour_in_Luang_Prabang_Laos.jpg", license: "CC BY-SA 4.0", artist: "Basile Morin" },
    { src: "/assets/industries/hotel/2.jpg", alt: "Entrance lobby of Amantaka luxury Resort & Hotel in Luang Prabang Laos.jpg", role: "story", title: "File:Entrance lobby of Amantaka luxury Resort & Hotel in Luang Prabang Laos.jpg", source: "https://commons.wikimedia.org/wiki/File:Entrance_lobby_of_Amantaka_luxury_Resort_%26_Hotel_in_Luang_Prabang_Laos.jpg", license: "CC BY-SA 4.0", artist: "Basile Morin" },
    { src: "/assets/industries/hotel/3.jpg", alt: "Grande Hotel, interior of original lobby on the ground floor of block A March 2012.jpg", role: "gallery", title: "File:Grande Hotel, interior of original lobby on the ground floor of block A March 2012.jpg", source: "https://commons.wikimedia.org/wiki/File:Grande_Hotel,_interior_of_original_lobby_on_the_ground_floor_of_block_A_March_2012.jpg", license: "CC BY-SA 3.0", artist: "Robertcruiming" },
  ],
  "delivery": [
    { src: "/assets/industries/delivery/1.jpg", alt: "Arlex heating oil delivery truck - Arlington, MA.jpg", role: "hero", title: "File:Arlex heating oil delivery truck - Arlington, MA.jpg", source: "https://commons.wikimedia.org/wiki/File:Arlex_heating_oil_delivery_truck_-_Arlington,_MA.jpg", license: "CC0", artist: "Daderot" },
    { src: "/assets/industries/delivery/2.jpg", alt: "Ben E. Keith Delivery Truck.jpg", role: "story", title: "File:Ben E. Keith Delivery Truck.jpg", source: "https://commons.wikimedia.org/wiki/File:Ben_E._Keith_Delivery_Truck.jpg", license: "CC BY-SA 4.0", artist: "Jasonbook99" },
    { src: "/assets/industries/delivery/3.jpg", alt: "Blue Bell Creameries Early Delivery Truck.jpg", role: "gallery", title: "File:Blue Bell Creameries Early Delivery Truck.jpg", source: "https://commons.wikimedia.org/wiki/File:Blue_Bell_Creameries_Early_Delivery_Truck.jpg", license: "CC BY-SA 4.0", artist: "Jim Evans" },
  ],
  "university": [
    { src: "/assets/industries/university/1.jpg", alt: "Adamu Adamu lecture hall federal university of lafia.jpg", role: "hero", title: "File:Adamu Adamu lecture hall federal university of lafia.jpg", source: "https://commons.wikimedia.org/wiki/File:Adamu_Adamu_lecture_hall_federal_university_of_lafia.jpg", license: "CC BY-SA 4.0", artist: "Eerat407" },
    { src: "/assets/industries/university/2.jpg", alt: "Dr. Hilla Limann Technical University Lecture Theater.jpg", role: "story", title: "File:Dr. Hilla Limann Technical University Lecture Theater.jpg", source: "https://commons.wikimedia.org/wiki/File:Dr._Hilla_Limann_Technical_University_Lecture_Theater.jpg", license: "CC0", artist: "ProfZacchaeus" },
    { src: "/assets/industries/university/3.jpg", alt: "Dr. Hilla Limann Technical University Lecture Theater 2.jpg", role: "gallery", title: "File:Dr. Hilla Limann Technical University Lecture Theater 2.jpg", source: "https://commons.wikimedia.org/wiki/File:Dr._Hilla_Limann_Technical_University_Lecture_Theater_2.jpg", license: "CC0", artist: "ProfZacchaeus" },
  ],
  "legal": [
    { src: "/assets/industries/legal/1.jpg", alt: "Books, office, Mary McLeod Bethune Council House NHS.jpg", role: "hero", title: "File:Books, office, Mary McLeod Bethune Council House NHS.jpg", source: "https://commons.wikimedia.org/wiki/File:Books,_office,_Mary_McLeod_Bethune_Council_House_NHS.jpg", license: "CC0", artist: "Ser Amantio di Nicolao" },
    { src: "/assets/industries/legal/2.jpg", alt: "Latham & Watkins Law Office Interior Riyadh - AKL Architects.jpg", role: "story", title: "File:Latham & Watkins Law Office Interior Riyadh - AKL Architects.jpg", source: "https://commons.wikimedia.org/wiki/File:Latham_%26_Watkins_Law_Office_Interior_Riyadh_-_AKL_Architects.jpg", license: "CC BY-SA 4.0", artist: "Aklaklakl" },
    { src: "/assets/industries/legal/3.jpg", alt: "Law Office New York City 1977.jpg", role: "gallery", title: "File:Law Office New York City 1977.jpg", source: "https://commons.wikimedia.org/wiki/File:Law_Office_New_York_City_1977.jpg", license: "CC BY-SA 3.0", artist: "According to this file: photograph by Norman McGrath   According to duplicate file: Susana Torre" },
  ],
  "photography": [
    { src: "/assets/industries/photography/1.jpg", alt: "A photographer holding a camera in 2025.jpg", role: "hero", title: "File:A photographer holding a camera in 2025.jpg", source: "https://commons.wikimedia.org/wiki/File:A_photographer_holding_a_camera_in_2025.jpg", license: "CC BY-SA 4.0", artist: "Miguel Discart &amp; Kiri Karma" },
    { src: "/assets/industries/photography/2.jpg", alt: "A professional photographer with photo camera records the images.jpg", role: "story", title: "File:A professional photographer with photo camera records the images.jpg", source: "https://commons.wikimedia.org/wiki/File:A_professional_photographer_with_photo_camera_records_the_images.jpg", license: "Public domain", artist: "Gentry George, U.S. Fish and Wildlife Service" },
    { src: "/assets/industries/photography/3.jpg", alt: "Will Thomas photographer on location in Western North Carolina.jpg (1 of 1).jpg", role: "gallery", title: "File:Will Thomas photographer on location in Western North Carolina.jpg (1 of 1).jpg", source: "https://commons.wikimedia.org/wiki/File:Will_Thomas_photographer_on_location_in_Western_North_Carolina.jpg_(1_of_1).jpg", license: "CC BY 4.0", artist: "WillThomas" },
  ],
  "agriculture": [
    { src: "/assets/industries/agriculture/1.jpg", alt: "Ambrosia Farm Produce Stand (28066608710).jpg", role: "hero", title: "File:Ambrosia Farm Produce Stand (28066608710).jpg", source: "https://commons.wikimedia.org/wiki/File:Ambrosia_Farm_Produce_Stand_(28066608710).jpg", license: "CC BY 2.0", artist: "Rick Obst from Eugene, United States" },
    { src: "/assets/industries/agriculture/2.jpg", alt: "Farm Produce.jpg", role: "story", title: "File:Farm Produce.jpg", source: "https://commons.wikimedia.org/wiki/File:Farm_Produce.jpg", license: "CC BY-SA 4.0", artist: "MutaiSam" },
    { src: "/assets/industries/agriculture/3.jpg", alt: "Farm produce at bakin dogo market.jpg", role: "gallery", title: "File:Farm produce at bakin dogo market.jpg", source: "https://commons.wikimedia.org/wiki/File:Farm_produce_at_bakin_dogo_market.jpg", license: "CC BY 4.0", artist: "Zmu'az4Z" },
  ],
  "accessories": [
    { src: "/assets/industries/accessories/1.jpg", alt: "Indonesian gold jewellery.jpg", role: "hero", title: "File:Indonesian gold jewellery.jpg", source: "https://commons.wikimedia.org/wiki/File:Indonesian_gold_jewellery.jpg", license: "CC BY-SA 4.0", artist: "ErikvanB" },
    { src: "/assets/industries/accessories/2.jpg", alt: "Maison Tabbah Necklace with diamonds and pearls.jpg", role: "story", title: "File:Maison Tabbah Necklace with diamonds and pearls.jpg", source: "https://commons.wikimedia.org/wiki/File:Maison_Tabbah_Necklace_with_diamonds_and_pearls.jpg", license: "CC BY-SA 4.0", artist: "Goodmitzvah" },
    { src: "/assets/industries/accessories/3.jpg", alt: "Vintage costume jewellery 02.jpg", role: "gallery", title: "File:Vintage costume jewellery 02.jpg", source: "https://commons.wikimedia.org/wiki/File:Vintage_costume_jewellery_02.jpg", license: "CC BY-SA 4.0", artist: "Smirkybec" },
  ],
  "salon": [
    { src: "/assets/industries/salon/1.jpg", alt: "Hair Salon Stations.jpg", role: "hero", title: "File:Hair Salon Stations.jpg", source: "https://commons.wikimedia.org/wiki/File:Hair_Salon_Stations.jpg", license: "CC BY-SA 4.0", artist: "" },
    { src: "/assets/industries/salon/2.jpg", alt: "Interior view of modern beauty salon.jpg", role: "story", title: "File:Interior view of modern beauty salon.jpg", source: "https://commons.wikimedia.org/wiki/File:Interior_view_of_modern_beauty_salon.jpg", license: "CC BY 2.0", artist: "Shixart1985" },
    { src: "/assets/industries/salon/3.jpg", alt: "Salon interior.jpg", role: "gallery", title: "File:Salon interior.jpg", source: "https://commons.wikimedia.org/wiki/File:Salon_interior.jpg", license: "CC BY 2.0", artist: "The original uploader was Wikidenizen at English Wikipedia." },
  ],
  "professional": [
    { src: "/assets/industries/professional/1.jpg", alt: "Kolb home office interior design by Zalaba.jpg", role: "hero", title: "File:Kolb home office interior design by Zalaba.jpg", source: "https://commons.wikimedia.org/wiki/File:Kolb_home_office_interior_design_by_Zalaba.jpg", license: "CC BY-SA 4.0", artist: "Zalabadesign" },
    { src: "/assets/industries/professional/2.jpg", alt: "Latham & Watkins Law Office Interior Riyadh - AKL Architects.jpg", role: "story", title: "File:Latham & Watkins Law Office Interior Riyadh - AKL Architects.jpg", source: "https://commons.wikimedia.org/wiki/File:Latham_%26_Watkins_Law_Office_Interior_Riyadh_-_AKL_Architects.jpg", license: "CC BY-SA 4.0", artist: "Aklaklakl" },
    { src: "/assets/industries/professional/3.jpg", alt: "Modern office space in historical building Børsen.jpg", role: "gallery", title: "File:Modern office space in historical building Børsen.jpg", source: "https://commons.wikimedia.org/wiki/File:Modern_office_space_in_historical_building_B%C3%B8rsen.jpg", license: "CC BY-SA 3.0", artist: "Knud Winckelmann" },
  ],
  "creative": [
    { src: "/assets/industries/creative/1.jpg", alt: "Artist Studio Artablism.jpg", role: "hero", title: "File:Artist Studio Artablism.jpg", source: "https://commons.wikimedia.org/wiki/File:Artist_Studio_Artablism.jpg", license: "CC BY-SA 4.0", artist: "Matthieu Crimersmois" },
    { src: "/assets/industries/creative/2.jpg", alt: "Graphic Designers.jpg", role: "story", title: "File:Graphic Designers.jpg", source: "https://commons.wikimedia.org/wiki/File:Graphic_Designers.jpg", license: "CC BY-SA 4.0", artist: "Dinma Nwankwo" },
    { src: "/assets/industries/creative/3.jpg", alt: "Make Space Studios, Workspace in Lambeth 2025-06-15.jpg", role: "gallery", title: "File:Make Space Studios, Workspace in Lambeth 2025-06-15.jpg", source: "https://commons.wikimedia.org/wiki/File:Make_Space_Studios,_Workspace_in_Lambeth_2025-06-15.jpg", license: "CC BY 4.0", artist: "Matt Brown" },
  ],
  "community": [
    { src: "/assets/industries/community/1.jpg", alt: "Ambrosia Farm Produce Stand (28066608710).jpg", role: "hero", title: "File:Ambrosia Farm Produce Stand (28066608710).jpg", source: "https://commons.wikimedia.org/wiki/File:Ambrosia_Farm_Produce_Stand_(28066608710).jpg", license: "CC BY 2.0", artist: "Rick Obst from Eugene, United States" },
    { src: "/assets/industries/community/2.jpg", alt: "Farm produce at bakin dogo market.jpg", role: "story", title: "File:Farm produce at bakin dogo market.jpg", source: "https://commons.wikimedia.org/wiki/File:Farm_produce_at_bakin_dogo_market.jpg", license: "CC BY 4.0", artist: "Zmu'az4Z" },
    { src: "/assets/industries/community/3.jpg", alt: "Inside of local market food shop in Hanoi - Dec 11, 2011.jpg", role: "gallery", title: "File:Inside of local market food shop in Hanoi - Dec 11, 2011.jpg", source: "https://commons.wikimedia.org/wiki/File:Inside_of_local_market_food_shop_in_Hanoi_-_Dec_11,_2011.jpg", license: "CC BY 2.0", artist: "Taiwai Yun" },
  ],
  "grocery": [
    { src: "/assets/industries/grocery/1.jpg", alt: "Interior of a КАМ supermarket in Skopje, 2026.jpg", role: "hero", title: "File:Interior of a КАМ supermarket in Skopje, 2026.jpg", source: "https://commons.wikimedia.org/wiki/File:Interior_of_a_%D0%9A%D0%90%D0%9C_supermarket_in_Skopje,_2026.jpg", license: "CC0", artist: "Bdx" },
    { src: "/assets/industries/grocery/2.jpg", alt: "SPAR supermarket interior Son Moro Cala Millor Mallorca.jpg", role: "story", title: "File:SPAR supermarket interior Son Moro Cala Millor Mallorca.jpg", source: "https://commons.wikimedia.org/wiki/File:SPAR_supermarket_interior_Son_Moro_Cala_Millor_Mallorca.jpg", license: "CC BY-SA 4.0", artist: "Steffen Mokosch" },
    { src: "/assets/industries/grocery/3.jpg", alt: "Winn-Dixie supermarket interior, Miami Florida 14 May 2024 - 2.jpg", role: "gallery", title: "File:Winn-Dixie supermarket interior, Miami Florida 14 May 2024 - 2.jpg", source: "https://commons.wikimedia.org/wiki/File:Winn-Dixie_supermarket_interior,_Miami_Florida_14_May_2024_-_2.jpg", license: "CC BY 2.0", artist: "Phillip Pessar" },
  ],
};

export const INDUSTRY_IMAGERY_KEY: Record<string, string> = {
  "agriculture": "agriculture",
  "auto-parts": "automotive",
  "bags-accessories": "accessories",
  "beauty": "beauty",
  "books": "community",
  "bridal": "fashion",
  "crafts": "community",
  "drinks": "food",
  "electronics": "electronics",
  "event-rentals": "catering",
  "fashion": "fashion",
  "fashion-rental": "fashion",
  "florists": "community",
  "food-manufacturing": "food",
  "footwear": "footwear",
  "furniture": "property",
  "general-retail": "community",
  "gifts": "accessories",
  "grocery": "grocery",
  "hair-wigs": "beauty",
  "handmade": "community",
  "home-appliances": "electronics",
  "import-export": "logistics",
  "jewelry": "jewelry",
  "livestock": "agriculture",
  "makeup": "beauty",
  "manufacturing": "home-trade",
  "modest-fashion": "fashion",
  "office-supplies": "community",
  "packaging": "home-trade",
  "party-supplies": "catering",
  "pharmacy": "health",
  "phones-computers": "electronics",
  "solar-energy": "home-trade",
  "stationery": "community",
  "water-supply": "home-trade",
  "wholesale": "logistics",
  "accounting": "professional",
  "art-galleries": "creative",
  "consulting": "professional",
  "digital": "creative",
  "digital-agency": "creative",
  "entertainment": "creative",
  "fintech": "professional",
  "hr-consulting": "professional",
  "insurance": "professional",
  "interior": "creative",
  "interior-architecture": "creative",
  "legal": "legal",
  "other": "community",
  "photography": "photography",
  "printing": "creative",
  "bakery": "food",
  "catering": "catering",
  "hotel": "hotel",
  "restaurant": "food",
  "automotive": "automotive",
  "car-rentals": "automotive",
  "construction": "home-trade",
  "coworking": "hotel",
  "logistics": "logistics",
  "marine-services": "logistics",
  "property-management": "real-estate",
  "real-estate": "real-estate",
  "rentals": "real-estate",
  "storage": "logistics",
  "cleaning": "home-trade",
  "dance-schools": "education",
  "dentistry": "health",
  "diagnostic-labs": "health",
  "driving-schools": "education",
  "education": "education",
  "electrical": "home-trade",
  "event-centres": "catering",
  "events": "catering",
  "fitness": "health",
  "healthcare": "health",
  "home-services": "home-trade",
  "language-schools": "education",
  "laundry": "home-trade",
  "mental-health": "health",
  "moving": "delivery",
  "music-schools": "education",
  "nail-studio": "beauty",
  "nonprofit": "community",
  "nutrition": "health",
  "online-courses": "education",
  "optometry": "health",
  "pest-control": "home-trade",
  "pet-grooming": "community",
  "pets": "community",
  "physiotherapy": "health",
  "plumbing": "home-trade",
  "qa-test-industry-renamed": "community",
  "recruitment": "professional",
  "religious": "community",
  "renewable-energy": "home-trade",
  "repair": "home-trade",
  "salon": "salon",
  "security-services": "professional",
  "spa-wellness": "beauty",
  "sports": "health",
  "tailoring": "fashion",
  "tattoo-piercing": "creative",
  "travel": "hotel",
  "veterinary": "health",
  "waste-management": "home-trade",
};

export function imageryKeyForIndustry(slug: string | null | undefined, fallback = "community"): string {
  return (slug && INDUSTRY_IMAGERY_KEY[slug]) || fallback;
}

export function imageSetForIndustry(slug: string | null | undefined, fallback = "community"): TemplateImage[] {
  const key = imageryKeyForIndustry(slug, fallback);
  return TEMPLATE_IMAGE_SETS[key] || TEMPLATE_IMAGE_SETS[fallback] || [];
}

export function imageForRole(slug: string | null | undefined, role: ImageRole, index = 0, fallback = "community"): string | null {
  const images = imageSetForIndustry(slug, fallback);
  const matching = images.filter(image => image.role === role);
  const pool = matching.length ? matching : images;
  return pool.length ? pool[index % pool.length].src : null;
}

export function galleryForIndustry(slug: string | null | undefined, fallback = "community"): TemplateImage[] {
  return imageSetForIndustry(slug, fallback);
}
