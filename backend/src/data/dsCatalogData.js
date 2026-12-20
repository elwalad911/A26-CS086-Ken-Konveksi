/**
 * FILE HASIL GENERATOR — JANGAN DIEDIT MANUAL.
 * Sumber: ai-ml/data/*.csv (katalog, bahan, aturan_harga_tunggal, faq).
 * Regenerasi: node backend/scripts/generateCatalogFromDs.js
 */
module.exports = {
  "source": {
    "dataset": "DS Ken Konveksi",
    "files": [
      "ai-ml/data/katalog.csv",
      "ai-ml/data/bahan.csv",
      "ai-ml/data/aturan_harga_tunggal.csv",
      "ai-ml/data/faq.csv"
    ],
    "counts": {
      "categories": 3,
      "products": 30,
      "materials": 16,
      "pricing_rules": 36,
      "global_pricing_rules": 3,
      "faqs": 8
    }
  },
  "categories": [
    {
      "slug": "celana",
      "name": "Celana",
      "description": "Katalog produk celana Ken Konveksi.",
      "sort_order": 1
    },
    {
      "slug": "jaket",
      "name": "Jaket",
      "description": "Katalog produk jaket Ken Konveksi.",
      "sort_order": 2
    },
    {
      "slug": "kemeja",
      "name": "Kemeja",
      "description": "Katalog produk kemeja Ken Konveksi.",
      "sort_order": 3
    }
  ],
  "materials": [
    {
      "code": "american-drill",
      "name": "American drill",
      "category_suitability": [
        "kemeja"
      ],
      "product_codes": [
        "PR027",
        "PR029",
        "PR031"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan American drill untuk produk Kemeja.",
      "best_for": "Lengan Panjang, PDH, Seragam Hotel"
    },
    {
      "code": "canvas",
      "name": "Canvas",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR010",
        "PR001"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Canvas untuk produk Celana.",
      "best_for": "Boardshort Kargo, Carpenter"
    },
    {
      "code": "corduroy",
      "name": "Corduroy",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR005"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Corduroy untuk produk Celana.",
      "best_for": "Jorts"
    },
    {
      "code": "cotton-poplin",
      "name": "Cotton Poplin",
      "category_suitability": [
        "kemeja"
      ],
      "product_codes": [
        "PR017"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Cotton Poplin untuk produk Kemeja.",
      "best_for": "Lengan Pendek"
    },
    {
      "code": "denim",
      "name": "Denim",
      "category_suitability": [
        "celana",
        "jaket"
      ],
      "product_codes": [
        "PR015",
        "PR004",
        "PR019"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Denim untuk produk Celana, Jaket.",
      "best_for": "Jeans Benang Putih, Jeans Wash, Berkerah"
    },
    {
      "code": "denim-spandex",
      "name": "Denim Spandex",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR012"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Denim Spandex untuk produk Celana.",
      "best_for": "Cutbray Tali Samping"
    },
    {
      "code": "drill",
      "name": "Drill",
      "category_suitability": [
        "kemeja"
      ],
      "product_codes": [
        "PR023"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Drill untuk produk Kemeja.",
      "best_for": "Lengan Pendek"
    },
    {
      "code": "dryfit",
      "name": "Dryfit",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR002",
        "PR020"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Dryfit untuk produk Celana.",
      "best_for": "Pendek Bergaris, Pendek Lapis Jaring"
    },
    {
      "code": "fleece",
      "name": "Fleece",
      "category_suitability": [
        "celana",
        "jaket"
      ],
      "product_codes": [
        "PR006",
        "PR030",
        "PR025",
        "PR026",
        "PR024"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Fleece untuk produk Celana, Jaket.",
      "best_for": "Jorts, Hoodie, Hoodie Ritsleting, Kerah Tinggi, Klasik"
    },
    {
      "code": "linen",
      "name": "Linen",
      "category_suitability": [
        "kemeja"
      ],
      "product_codes": [
        "PR028"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Linen untuk produk Kemeja.",
      "best_for": "Summer"
    },
    {
      "code": "microfiber",
      "name": "Microfiber",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR011"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Microfiber untuk produk Celana.",
      "best_for": "Boardshort"
    },
    {
      "code": "nylon",
      "name": "Nylon",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR022"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Nylon untuk produk Celana.",
      "best_for": "Boardshort Kargo"
    },
    {
      "code": "parachute",
      "name": "Parachute",
      "category_suitability": [
        "jaket"
      ],
      "product_codes": [
        "PR009"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Parachute untuk produk Jaket.",
      "best_for": "Windbreaker"
    },
    {
      "code": "stretch-denim",
      "name": "Stretch Denim",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR013",
        "PR014"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Stretch Denim untuk produk Celana.",
      "best_for": "Cutbray Bersabuk, Cutbray Tali Depan"
    },
    {
      "code": "terry",
      "name": "Terry",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR018"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Terry untuk produk Celana.",
      "best_for": "Klasik"
    },
    {
      "code": "twill",
      "name": "Twill",
      "category_suitability": [
        "celana"
      ],
      "product_codes": [
        "PR016",
        "PR003",
        "PR007",
        "PR033"
      ],
      "gsm": "",
      "thickness": "",
      "characteristics": "Bahan Twill untuk produk Celana.",
      "best_for": "Boardshort, Boardshort Bersabuk, Boardshort Kargo, Chinos"
    }
  ],
  "products": [
    {
      "product_code": "PR001",
      "category": "celana",
      "category_name": "Celana",
      "material": "Canvas",
      "material_code": "canvas",
      "model": "Carpenter",
      "slug": "celana-canvas-carpenter",
      "name": "Carpenter – Canvas",
      "drive_url": "https://drive.google.com/file/d/1Kn3NPJRtmnn7KXBBsBefISQm8cPtuLXY/view?usp=drive_link",
      "drive_file_id": "1Kn3NPJRtmnn7KXBBsBefISQm8cPtuLXY",
      "photo_file": "celana carpenter(canvas).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL004"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Carpenter berbahan Canvas untuk kategori Celana.",
      "highlights": [
        "Model Carpenter",
        "Bahan Canvas",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR002",
      "category": "celana",
      "category_name": "Celana",
      "material": "Dryfit",
      "material_code": "dryfit",
      "model": "Pendek Bergaris",
      "slug": "celana-dryfit-pendek-bergaris",
      "name": "Pendek Bergaris – Dryfit",
      "drive_url": "https://drive.google.com/file/d/1qVYlkGokBfqV_NMz5N1YbrS4bqQXl34J/view?usp=drive_link",
      "drive_file_id": "1qVYlkGokBfqV_NMz5N1YbrS4bqQXl34J",
      "photo_file": "celana pendek garis.jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL005"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Pendek Bergaris berbahan Dryfit untuk kategori Celana.",
      "highlights": [
        "Model Pendek Bergaris",
        "Bahan Dryfit",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR003",
      "category": "celana",
      "category_name": "Celana",
      "material": "Twill",
      "material_code": "twill",
      "model": "Boardshort Bersabuk",
      "slug": "celana-twill-boardshort-bersabuk",
      "name": "Boardshort Bersabuk – Twill",
      "drive_url": "https://drive.google.com/file/d/1nDcF_4FL0PKDCuj6O-JDRZCgcZUcatJI/view?usp=drive_link",
      "drive_file_id": "1nDcF_4FL0PKDCuj6O-JDRZCgcZUcatJI",
      "photo_file": "Celana Bordir (Twill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL006"
      ],
      "service_types": [
        "stok"
      ],
      "description": "Boardshort Bersabuk berbahan Twill untuk kategori Celana.",
      "highlights": [
        "Model Boardshort Bersabuk",
        "Bahan Twill",
        "Layanan: stok"
      ]
    },
    {
      "product_code": "PR004",
      "category": "celana",
      "category_name": "Celana",
      "material": "Denim",
      "material_code": "denim",
      "model": "Jeans Wash",
      "slug": "celana-denim-jeans-wash",
      "name": "Jeans Wash – Denim",
      "drive_url": "https://drive.google.com/file/d/119HBcW_E0clIefE3_w0jYkXRCEzAwc1P/view?usp=drive_link",
      "drive_file_id": "119HBcW_E0clIefE3_w0jYkXRCEzAwc1P",
      "photo_file": "celana pendek jeans wash (denim).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL007"
      ],
      "service_types": [
        "stok"
      ],
      "description": "Jeans Wash berbahan Denim untuk kategori Celana.",
      "highlights": [
        "Model Jeans Wash",
        "Bahan Denim",
        "Layanan: stok"
      ]
    },
    {
      "product_code": "PR005",
      "category": "celana",
      "category_name": "Celana",
      "material": "Corduroy",
      "material_code": "corduroy",
      "model": "Jorts",
      "slug": "celana-corduroy-jorts",
      "name": "Jorts – Corduroy",
      "drive_url": "https://drive.google.com/file/d/1WgRACNo6ErHK31i-g36cwHYk4AF-E2QL/view?usp=drive_link",
      "drive_file_id": "1WgRACNo6ErHK31i-g36cwHYk4AF-E2QL",
      "photo_file": "Celana Jorts (Corduroy).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL008"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Jorts berbahan Corduroy untuk kategori Celana.",
      "highlights": [
        "Model Jorts",
        "Bahan Corduroy",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR006",
      "category": "celana",
      "category_name": "Celana",
      "material": "Fleece",
      "material_code": "fleece",
      "model": "Jorts",
      "slug": "celana-fleece-jorts",
      "name": "Jorts – Fleece",
      "drive_url": "https://drive.google.com/file/d/1-zzSYGrEvdUgHdXfxRQh9onWq-m8pGxb/view?usp=drive_link",
      "drive_file_id": "1-zzSYGrEvdUgHdXfxRQh9onWq-m8pGxb",
      "photo_file": "celana jorts (fleece).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL009"
      ],
      "service_types": [
        "stok"
      ],
      "description": "Jorts berbahan Fleece untuk kategori Celana.",
      "highlights": [
        "Model Jorts",
        "Bahan Fleece",
        "Layanan: stok"
      ]
    },
    {
      "product_code": "PR007",
      "category": "celana",
      "category_name": "Celana",
      "material": "Twill",
      "material_code": "twill",
      "model": "Boardshort Kargo",
      "slug": "celana-twill-boardshort-kargo",
      "name": "Boardshort Kargo – Twill",
      "drive_url": "https://drive.google.com/file/d/1JtAPks1Cn67_-zpZCnYFTRpvh586W4P2/view?usp=drive_link",
      "drive_file_id": "1JtAPks1Cn67_-zpZCnYFTRpvh586W4P2",
      "photo_file": "celana cargo boardshort pendek (twill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL010"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Boardshort Kargo berbahan Twill untuk kategori Celana.",
      "highlights": [
        "Model Boardshort Kargo",
        "Bahan Twill",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR009",
      "category": "jaket",
      "category_name": "Jaket",
      "material": "Parachute",
      "material_code": "parachute",
      "model": "Windbreaker",
      "slug": "jaket-parachute-windbreaker",
      "name": "Windbreaker – Parachute",
      "drive_url": "https://drive.google.com/file/d/1JMbXC2q_tQNdQq0Rwo0SqAjGiHKxrrN3/view?usp=drive_link",
      "drive_file_id": "1JMbXC2q_tQNdQq0Rwo0SqAjGiHKxrrN3",
      "photo_file": "jaket windbreaker(parasut).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL023"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Windbreaker berbahan Parachute untuk kategori Jaket.",
      "highlights": [
        "Model Windbreaker",
        "Bahan Parachute",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR010",
      "category": "celana",
      "category_name": "Celana",
      "material": "Canvas",
      "material_code": "canvas",
      "model": "Boardshort Kargo",
      "slug": "celana-canvas-boardshort-kargo",
      "name": "Boardshort Kargo – Canvas",
      "drive_url": "https://drive.google.com/file/d/1tsbbOztIdhNqlAguOz1z1YJQEWRutEJp/view?usp=drive_link",
      "drive_file_id": "1tsbbOztIdhNqlAguOz1z1YJQEWRutEJp",
      "photo_file": "Celana Boardshort Cargo (Canvas).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL011"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Boardshort Kargo berbahan Canvas untuk kategori Celana.",
      "highlights": [
        "Model Boardshort Kargo",
        "Bahan Canvas",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR011",
      "category": "celana",
      "category_name": "Celana",
      "material": "Microfiber",
      "material_code": "microfiber",
      "model": "Boardshort",
      "slug": "celana-microfiber-boardshort",
      "name": "Boardshort – Microfiber",
      "drive_url": "https://drive.google.com/file/d/1OKkU0JLmx0LlV9NAQ9E8-mbIBdxABHRP/view?usp=drive_link",
      "drive_file_id": "1OKkU0JLmx0LlV9NAQ9E8-mbIBdxABHRP",
      "photo_file": "Celana Boardshort Summer (Microfiber).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL012",
        "RL013"
      ],
      "service_types": [
        "produksi",
        "ongkos_proses"
      ],
      "description": "Boardshort berbahan Microfiber untuk kategori Celana.",
      "highlights": [
        "Model Boardshort",
        "Bahan Microfiber",
        "Layanan: produksi, ongkos_proses"
      ]
    },
    {
      "product_code": "PR012",
      "category": "celana",
      "category_name": "Celana",
      "material": "Denim Spandex",
      "material_code": "denim-spandex",
      "model": "Cutbray Tali Samping",
      "slug": "celana-denim-spandex-cutbray-tali-samping",
      "name": "Cutbray Tali Samping – Denim Spandex",
      "drive_url": "https://drive.google.com/file/d/1AxGyp09Wa-TKXInrqua1_FOX7NtVSUbC/view?usp=drive_link",
      "drive_file_id": "1AxGyp09Wa-TKXInrqua1_FOX7NtVSUbC",
      "photo_file": "Celana Cutbray tali samping(Denim Spandex).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL014"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Cutbray Tali Samping berbahan Denim Spandex untuk kategori Celana.",
      "highlights": [
        "Model Cutbray Tali Samping",
        "Bahan Denim Spandex",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR013",
      "category": "celana",
      "category_name": "Celana",
      "material": "Stretch Denim",
      "material_code": "stretch-denim",
      "model": "Cutbray Bersabuk",
      "slug": "celana-stretch-denim-cutbray-bersabuk",
      "name": "Cutbray Bersabuk – Stretch Denim",
      "drive_url": "https://drive.google.com/file/d/1u_mRKNwwrzw0EDuEpCDA0qnJLs3GO2Ch/view?usp=drive_link",
      "drive_file_id": "1u_mRKNwwrzw0EDuEpCDA0qnJLs3GO2Ch",
      "photo_file": "Celana Denim Cutbray Washed (Stretch Denim).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL015"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Cutbray Bersabuk berbahan Stretch Denim untuk kategori Celana.",
      "highlights": [
        "Model Cutbray Bersabuk",
        "Bahan Stretch Denim",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR014",
      "category": "celana",
      "category_name": "Celana",
      "material": "Stretch Denim",
      "material_code": "stretch-denim",
      "model": "Cutbray Tali Depan",
      "slug": "celana-stretch-denim-cutbray-tali-depan",
      "name": "Cutbray Tali Depan – Stretch Denim",
      "drive_url": "https://drive.google.com/file/d/1Cmz6epHhxtEo8ok3SnTaoW1_4qhvf5Ug/view?usp=drive_link",
      "drive_file_id": "1Cmz6epHhxtEo8ok3SnTaoW1_4qhvf5Ug",
      "photo_file": "Celana Cutbray Tali Depan.jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL016"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Cutbray Tali Depan berbahan Stretch Denim untuk kategori Celana.",
      "highlights": [
        "Model Cutbray Tali Depan",
        "Bahan Stretch Denim",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR015",
      "category": "celana",
      "category_name": "Celana",
      "material": "Denim",
      "material_code": "denim",
      "model": "Jeans Benang Putih",
      "slug": "celana-denim-jeans-benang-putih",
      "name": "Jeans Benang Putih – Denim",
      "drive_url": "https://drive.google.com/file/d/191f8L1hnfV-4lzg3CZKroWLLZbufzsDE/view?usp=drive_link",
      "drive_file_id": "191f8L1hnfV-4lzg3CZKroWLLZbufzsDE",
      "photo_file": "Celana Jeans Benang Putih (Denim).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL017"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Jeans Benang Putih berbahan Denim untuk kategori Celana.",
      "highlights": [
        "Model Jeans Benang Putih",
        "Bahan Denim",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR016",
      "category": "celana",
      "category_name": "Celana",
      "material": "Twill",
      "material_code": "twill",
      "model": "Boardshort",
      "slug": "celana-twill-boardshort",
      "name": "Boardshort – Twill",
      "drive_url": "https://drive.google.com/file/d/1HRIUdh9UVpeqNQm3S-hqk665euaeUzcl/view?usp=drive_link",
      "drive_file_id": "1HRIUdh9UVpeqNQm3S-hqk665euaeUzcl",
      "photo_file": "Celana Boardshort Tali (Twill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL018"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Boardshort berbahan Twill untuk kategori Celana.",
      "highlights": [
        "Model Boardshort",
        "Bahan Twill",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR017",
      "category": "kemeja",
      "category_name": "Kemeja",
      "material": "Cotton Poplin",
      "material_code": "cotton-poplin",
      "model": "Lengan Pendek",
      "slug": "kemeja-cotton-poplin-lengan-pendek",
      "name": "Lengan Pendek – Cotton Poplin",
      "drive_url": "https://drive.google.com/file/d/1WP4clGe1HVR5ax9cnh2KuMRVh4Ksvv1G/view?usp=drive_link",
      "drive_file_id": "1WP4clGe1HVR5ax9cnh2KuMRVh4Ksvv1G",
      "photo_file": "Kemeja Lengan Pendek (Cottoon Poplin).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL030",
        "RL031"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Lengan Pendek berbahan Cotton Poplin untuk kategori Kemeja.",
      "highlights": [
        "Model Lengan Pendek",
        "Bahan Cotton Poplin",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR018",
      "category": "celana",
      "category_name": "Celana",
      "material": "Terry",
      "material_code": "terry",
      "model": "Klasik",
      "slug": "celana-terry-klasik",
      "name": "Klasik – Terry",
      "drive_url": "https://drive.google.com/file/d/1kPfHhZoxaKaC94ynbCizcDIN0l3kckAD/view?usp=drive_link",
      "drive_file_id": "1kPfHhZoxaKaC94ynbCizcDIN0l3kckAD",
      "photo_file": "celana boardshort klasik wanita (terry).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL019"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Klasik berbahan Terry untuk kategori Celana.",
      "highlights": [
        "Model Klasik",
        "Bahan Terry",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR019",
      "category": "jaket",
      "category_name": "Jaket",
      "material": "Denim",
      "material_code": "denim",
      "model": "Berkerah",
      "slug": "jaket-denim-berkerah",
      "name": "Berkerah – Denim",
      "drive_url": "https://drive.google.com/file/d/14cqAILVJ27Yow-GFTzlKux40QGqxFwt1/view?usp=drive_link",
      "drive_file_id": "14cqAILVJ27Yow-GFTzlKux40QGqxFwt1",
      "photo_file": "jaket jeans berkerah (denim).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL025"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Berkerah berbahan Denim untuk kategori Jaket.",
      "highlights": [
        "Model Berkerah",
        "Bahan Denim",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR020",
      "category": "celana",
      "category_name": "Celana",
      "material": "Dryfit",
      "material_code": "dryfit",
      "model": "Pendek Lapis Jaring",
      "slug": "celana-dryfit-pendek-lapis-jaring",
      "name": "Pendek Lapis Jaring – Dryfit",
      "drive_url": "https://drive.google.com/file/d/1P_EQra30-5bJQrPzuELkXU1yIcpFm0To/view?usp=drive_link",
      "drive_file_id": "1P_EQra30-5bJQrPzuELkXU1yIcpFm0To",
      "photo_file": "celana pendek kantong jaring.jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL020"
      ],
      "service_types": [
        "ongkos_proses"
      ],
      "description": "Pendek Lapis Jaring berbahan Dryfit untuk kategori Celana.",
      "highlights": [
        "Model Pendek Lapis Jaring",
        "Bahan Dryfit",
        "Layanan: ongkos_proses"
      ]
    },
    {
      "product_code": "PR022",
      "category": "celana",
      "category_name": "Celana",
      "material": "Nylon",
      "material_code": "nylon",
      "model": "Boardshort Kargo",
      "slug": "celana-nylon-boardshort-kargo",
      "name": "Boardshort Kargo – Nylon",
      "drive_url": "https://drive.google.com/file/d/1_3Dpw929Z0ge2cYs1ypmtPtr8umE664B/view?usp=drive_link",
      "drive_file_id": "1_3Dpw929Z0ge2cYs1ypmtPtr8umE664B",
      "photo_file": "celana boardshort kargo (nilon).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL021"
      ],
      "service_types": [
        "stok"
      ],
      "description": "Boardshort Kargo berbahan Nylon untuk kategori Celana.",
      "highlights": [
        "Model Boardshort Kargo",
        "Bahan Nylon",
        "Layanan: stok"
      ]
    },
    {
      "product_code": "PR023",
      "category": "kemeja",
      "category_name": "Kemeja",
      "material": "Drill",
      "material_code": "drill",
      "model": "Lengan Pendek",
      "slug": "kemeja-drill-lengan-pendek",
      "name": "Lengan Pendek – Drill",
      "drive_url": "https://drive.google.com/file/d/1XfZ_dDLXC758skckPZ8-pw-H9EB1qeCC/view?usp=drive_link",
      "drive_file_id": "1XfZ_dDLXC758skckPZ8-pw-H9EB1qeCC",
      "photo_file": "kemeja lengan pendek (drill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL032",
        "RL033"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Lengan Pendek berbahan Drill untuk kategori Kemeja.",
      "highlights": [
        "Model Lengan Pendek",
        "Bahan Drill",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR024",
      "category": "jaket",
      "category_name": "Jaket",
      "material": "Fleece",
      "material_code": "fleece",
      "model": "Klasik",
      "slug": "jaket-fleece-klasik",
      "name": "Klasik – Fleece",
      "drive_url": "https://drive.google.com/file/d/1qIOaGdicv5mk2gytOd5Gkh21uacRuyeK/view?usp=drive_link",
      "drive_file_id": "1qIOaGdicv5mk2gytOd5Gkh21uacRuyeK",
      "photo_file": "Jacket Klasik (Fleece).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL026"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Klasik berbahan Fleece untuk kategori Jaket.",
      "highlights": [
        "Model Klasik",
        "Bahan Fleece",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR025",
      "category": "jaket",
      "category_name": "Jaket",
      "material": "Fleece",
      "material_code": "fleece",
      "model": "Hoodie Ritsleting",
      "slug": "jaket-fleece-hoodie-ritsleting",
      "name": "Hoodie Ritsleting – Fleece",
      "drive_url": "https://drive.google.com/file/d/1hQoof442xW8a0bRnnmrymdCZpTdSU8c1/view?usp=drive_link",
      "drive_file_id": "1hQoof442xW8a0bRnnmrymdCZpTdSU8c1",
      "photo_file": "Hoodie Ritsleting (Fleece).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL027"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Hoodie Ritsleting berbahan Fleece untuk kategori Jaket.",
      "highlights": [
        "Model Hoodie Ritsleting",
        "Bahan Fleece",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR026",
      "category": "jaket",
      "category_name": "Jaket",
      "material": "Fleece",
      "material_code": "fleece",
      "model": "Kerah Tinggi",
      "slug": "jaket-fleece-kerah-tinggi",
      "name": "Kerah Tinggi – Fleece",
      "drive_url": "https://drive.google.com/file/d/1SM_OqkCrZVrrEXLeCFOruqDCURxRkSB1/view?usp=drive_link",
      "drive_file_id": "1SM_OqkCrZVrrEXLeCFOruqDCURxRkSB1",
      "photo_file": "Jacket Kerah Tinggi (Fleece).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL028"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Kerah Tinggi berbahan Fleece untuk kategori Jaket.",
      "highlights": [
        "Model Kerah Tinggi",
        "Bahan Fleece",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR027",
      "category": "kemeja",
      "category_name": "Kemeja",
      "material": "American drill",
      "material_code": "american-drill",
      "model": "Lengan Panjang",
      "slug": "kemeja-american-drill-lengan-panjang",
      "name": "Lengan Panjang – American drill",
      "drive_url": "https://drive.google.com/file/d/1QUEhYFuL3u4edkvYI-3hTzv_QThIe0B7/view?usp=drive_link",
      "drive_file_id": "1QUEhYFuL3u4edkvYI-3hTzv_QThIe0B7",
      "photo_file": "kemeja lengan pendek (american drill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL034"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Lengan Panjang berbahan American drill untuk kategori Kemeja.",
      "highlights": [
        "Model Lengan Panjang",
        "Bahan American drill",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR028",
      "category": "kemeja",
      "category_name": "Kemeja",
      "material": "Linen",
      "material_code": "linen",
      "model": "Summer",
      "slug": "kemeja-linen-summer",
      "name": "Summer – Linen",
      "drive_url": "https://drive.google.com/file/d/1NyuS_4GQJM7EauFoKjnoRZwcjSLdBQpc/view?usp=drive_link",
      "drive_file_id": "1NyuS_4GQJM7EauFoKjnoRZwcjSLdBQpc",
      "photo_file": "Kemeja Summer (Linen).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL035"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Summer berbahan Linen untuk kategori Kemeja.",
      "highlights": [
        "Model Summer",
        "Bahan Linen",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR029",
      "category": "kemeja",
      "category_name": "Kemeja",
      "material": "American drill",
      "material_code": "american-drill",
      "model": "PDH",
      "slug": "kemeja-american-drill-pdh",
      "name": "PDH – American drill",
      "drive_url": "https://drive.google.com/file/d/16cx1mkGJgYnHL2W7oQVYh9cyDcaL9si4/view?usp=drive_link",
      "drive_file_id": "16cx1mkGJgYnHL2W7oQVYh9cyDcaL9si4",
      "photo_file": "kemeja formal_ pdh (american drill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL036"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "PDH berbahan American drill untuk kategori Kemeja.",
      "highlights": [
        "Model PDH",
        "Bahan American drill",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR030",
      "category": "jaket",
      "category_name": "Jaket",
      "material": "Fleece",
      "material_code": "fleece",
      "model": "Hoodie",
      "slug": "jaket-fleece-hoodie",
      "name": "Hoodie – Fleece",
      "drive_url": "https://drive.google.com/file/d/1edKwNQudSSuPClOMFYrYCKBf0X2jkacm/view?usp=drive_link",
      "drive_file_id": "1edKwNQudSSuPClOMFYrYCKBf0X2jkacm",
      "photo_file": "jaket hoodie fleece.jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL029"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Hoodie berbahan Fleece untuk kategori Jaket.",
      "highlights": [
        "Model Hoodie",
        "Bahan Fleece",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR031",
      "category": "kemeja",
      "category_name": "Kemeja",
      "material": "American drill",
      "material_code": "american-drill",
      "model": "Seragam Hotel",
      "slug": "kemeja-american-drill-seragam-hotel",
      "name": "Seragam Hotel – American drill",
      "drive_url": "https://drive.google.com/file/d/1rLHIX8VZcfItaMRI-q6YK4EQJwQP4pf_/view?usp=drive_link",
      "drive_file_id": "1rLHIX8VZcfItaMRI-q6YK4EQJwQP4pf_",
      "photo_file": "kemeja bordir _ seragam hotel (american drill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL037"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Seragam Hotel berbahan American drill untuk kategori Kemeja.",
      "highlights": [
        "Model Seragam Hotel",
        "Bahan American drill",
        "Layanan: produksi"
      ]
    },
    {
      "product_code": "PR033",
      "category": "celana",
      "category_name": "Celana",
      "material": "Twill",
      "material_code": "twill",
      "model": "Chinos",
      "slug": "celana-twill-chinos",
      "name": "Chinos – Twill",
      "drive_url": "https://drive.google.com/file/d/14cw0ELwqw0wfuQQblz-PySdvktvKZu-I/view?usp=drive_link",
      "drive_file_id": "14cw0ELwqw0wfuQQblz-PySdvktvKZu-I",
      "photo_file": "celana panjang chinos (twill).jpg",
      "image_url": "",
      "pricing_rule_codes": [
        "RL022"
      ],
      "service_types": [
        "produksi"
      ],
      "description": "Chinos berbahan Twill untuk kategori Celana.",
      "highlights": [
        "Model Chinos",
        "Bahan Twill",
        "Layanan: produksi"
      ]
    }
  ],
  "pricing_rules": [
    {
      "rule_code": "RL001",
      "product_code": null,
      "component_name": "Jasa Bordir (per pcs)",
      "service_type": "jasa_bordir",
      "material_provider": "semua",
      "min_quantity": 1,
      "max_quantity": 99999,
      "min_unit_price": 15000,
      "max_unit_price": 15000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Kalikan dengan jumlah pcs yang dibordir."
    },
    {
      "rule_code": "RL002",
      "product_code": null,
      "component_name": "Pembuatan File Bordir (1–100 pcs)",
      "service_type": "file_bordir",
      "material_provider": "semua",
      "min_quantity": 1,
      "max_quantity": 100,
      "min_unit_price": 35000,
      "max_unit_price": 35000,
      "unit": "desain",
      "status_rule": "terkunci",
      "notes": "Kalikan dengan jumlah desain berbeda untuk total pesanan hingga 100 pcs."
    },
    {
      "rule_code": "RL003",
      "product_code": null,
      "component_name": "Pembuatan File Bordir (>100 pcs)",
      "service_type": "file_bordir",
      "material_provider": "semua",
      "min_quantity": 101,
      "max_quantity": 99999,
      "min_unit_price": 0,
      "max_unit_price": 0,
      "unit": "desain",
      "status_rule": "terkunci",
      "notes": "Biaya pembuatan file desain gratis untuk total pesanan mulai 101 pcs."
    },
    {
      "rule_code": "RL004",
      "product_code": "PR001",
      "component_name": "Celana Carpenter – Canvas",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 75000,
      "max_unit_price": 75000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 16 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL005",
      "product_code": "PR002",
      "component_name": "Celana Pendek Bergaris – Dryfit",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 75000,
      "max_unit_price": 75000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 20 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL006",
      "product_code": "PR003",
      "component_name": "Celana Boardshort Bersabuk – Twill",
      "service_type": "stok",
      "material_provider": "konveksi",
      "min_quantity": 1,
      "max_quantity": 99999,
      "min_unit_price": 104000,
      "max_unit_price": 104000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Harga produk jadi saat stok tersedia."
    },
    {
      "rule_code": "RL007",
      "product_code": "PR004",
      "component_name": "Celana Jeans Wash – Denim",
      "service_type": "stok",
      "material_provider": "konveksi",
      "min_quantity": 1,
      "max_quantity": 99999,
      "min_unit_price": 125000,
      "max_unit_price": 125000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Harga produk jadi saat stok tersedia."
    },
    {
      "rule_code": "RL008",
      "product_code": "PR005",
      "component_name": "Celana Jorts – Corduroy",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 75000,
      "max_unit_price": 75000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 22 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL009",
      "product_code": "PR006",
      "component_name": "Celana Jorts – Fleece",
      "service_type": "stok",
      "material_provider": "konveksi",
      "min_quantity": 1,
      "max_quantity": 99999,
      "min_unit_price": 100000,
      "max_unit_price": 100000,
      "unit": "pcs",
      "status_rule": "perlu_konfirmasi",
      "notes": "Acuan stok 9 pcs. Konfirmasi bahan karena nota menyebut Twill dan katalog mencantumkan Fleece."
    },
    {
      "rule_code": "RL010",
      "product_code": "PR007",
      "component_name": "Celana Boardshort Kargo – Twill",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 139000,
      "max_unit_price": 139000,
      "unit": "pcs",
      "status_rule": "perlu_konfirmasi",
      "notes": "Acuan produksi 303 pcs. Konfirmasi bahan karena nota menyebut Terry dan katalog mencantumkan Twill."
    },
    {
      "rule_code": "RL011",
      "product_code": "PR010",
      "component_name": "Celana Boardshort Kargo – Canvas",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 95000,
      "max_unit_price": 95000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 150 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL012",
      "product_code": "PR011",
      "component_name": "Celana Boardshort – Microfiber (Produksi)",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 95000,
      "max_unit_price": 95000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan dua pesanan produksi, masing-masing 32 pcs dan 50 pcs, dengan bahan pelanggan."
    },
    {
      "rule_code": "RL013",
      "product_code": "PR011",
      "component_name": "Celana Boardshort – Microfiber (Ongkos Proses)",
      "service_type": "ongkos_proses",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 50000,
      "max_unit_price": 50000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Ongkos jahit atau proses parsial. Acuan historis 6 pcs."
    },
    {
      "rule_code": "RL014",
      "product_code": "PR012",
      "component_name": "Celana Cutbray Tali Samping – Denim Spandex",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 90000,
      "max_unit_price": 90000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi dengan bahan pelanggan."
    },
    {
      "rule_code": "RL015",
      "product_code": "PR013",
      "component_name": "Celana Cutbray Bersabuk – Stretch Denim",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 90000,
      "max_unit_price": 90000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 13 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL016",
      "product_code": "PR014",
      "component_name": "Celana Cutbray Tali Depan – Stretch Denim",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 90000,
      "max_unit_price": 90000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 13 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL017",
      "product_code": "PR015",
      "component_name": "Celana Jeans Benang Putih – Denim",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 75000,
      "max_unit_price": 75000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 21 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL018",
      "product_code": "PR016",
      "component_name": "Celana Boardshort – Twill",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 95000,
      "max_unit_price": 95000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 33 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL019",
      "product_code": "PR018",
      "component_name": "Celana Klasik – Terry",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 100000,
      "max_unit_price": 100000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 10 pcs. Penyedia bahan konveksi merupakan asumsi."
    },
    {
      "rule_code": "RL020",
      "product_code": "PR020",
      "component_name": "Celana Pendek Lapis Jaring – Dryfit",
      "service_type": "ongkos_proses",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 75000,
      "max_unit_price": 75000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan ongkos proses 48 pcs dengan bahan pelanggan."
    },
    {
      "rule_code": "RL021",
      "product_code": "PR022",
      "component_name": "Celana Boardshort Kargo – Nylon",
      "service_type": "stok",
      "material_provider": "konveksi",
      "min_quantity": 1,
      "max_quantity": 99999,
      "min_unit_price": 90000,
      "max_unit_price": 90000,
      "unit": "pcs",
      "status_rule": "perlu_konfirmasi",
      "notes": "Acuan stok 10 pcs. Konfirmasi bahan karena nota menyebut Terry dan katalog mencantumkan Nylon."
    },
    {
      "rule_code": "RL022",
      "product_code": "PR033",
      "component_name": "Celana Chinos – Twill (Bahan Pelanggan)",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 75000,
      "max_unit_price": 95000,
      "unit": "pcs",
      "status_rule": "estimasi_faq",
      "notes": "Kisaran umum dari FAQ untuk produksi celana dengan kain pelanggan."
    },
    {
      "rule_code": "RL023",
      "product_code": "PR009",
      "component_name": "Jaket Windbreaker – Parachute",
      "service_type": "produksi",
      "material_provider": "tidak_tercatat",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 130000,
      "max_unit_price": 130000,
      "unit": "pcs",
      "status_rule": "estimasi_simulasi",
      "notes": "Gunakan Rp130.000/pcs untuk simulasi, sesuai nota 30 pcs. Nota 35 pcs mencatat Rp120.000/pcs. Harga akhir dikonfirmasi owner."
    },
    {
      "rule_code": "RL025",
      "product_code": "PR019",
      "component_name": "Jaket Berkerah – Denim",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 130000,
      "max_unit_price": 130000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 21 pcs dengan bahan konveksi."
    },
    {
      "rule_code": "RL026",
      "product_code": "PR024",
      "component_name": "Jaket Klasik – Fleece",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 164000,
      "max_unit_price": 164000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 120 pcs dalam satu pesanan."
    },
    {
      "rule_code": "RL027",
      "product_code": "PR025",
      "component_name": "Jaket Hoodie Ritsleting – Fleece",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 173000,
      "max_unit_price": 173000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 80 pcs dengan bahan konveksi."
    },
    {
      "rule_code": "RL028",
      "product_code": "PR026",
      "component_name": "Jaket Kerah Tinggi – Fleece",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 173000,
      "max_unit_price": 173000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 80 pcs dengan bahan konveksi."
    },
    {
      "rule_code": "RL029",
      "product_code": "PR030",
      "component_name": "Jaket Hoodie – Fleece",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 130000,
      "max_unit_price": 130000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Acuan produksi 31 pcs pada item nota PS004-01."
    },
    {
      "rule_code": "RL030",
      "product_code": "PR017",
      "component_name": "Kemeja Lengan Pendek – Cotton Poplin (Bahan Konveksi)",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 100000,
      "max_unit_price": 110000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Tarif simulasi termasuk bahan dari konveksi."
    },
    {
      "rule_code": "RL031",
      "product_code": "PR017",
      "component_name": "Kemeja Lengan Pendek – Cotton Poplin (Bahan Pelanggan)",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 85000,
      "max_unit_price": 85000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Ongkos produksi saat kain disediakan pelanggan. Acuan 34 pcs."
    },
    {
      "rule_code": "RL032",
      "product_code": "PR023",
      "component_name": "Kemeja Lengan Pendek – Drill (Bahan Konveksi)",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 100000,
      "max_unit_price": 110000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Tarif simulasi dengan bahan Drill dari konveksi."
    },
    {
      "rule_code": "RL033",
      "product_code": "PR023",
      "component_name": "Kemeja Lengan Pendek – Drill (Bahan Pelanggan)",
      "service_type": "produksi",
      "material_provider": "pelanggan",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 135000,
      "max_unit_price": 135000,
      "unit": "pcs",
      "status_rule": "perlu_konfirmasi",
      "notes": "Nota 20 pcs mencatat Rp135.000/pcs. Konfirmasi apakah harga tersebut sudah termasuk bahan."
    },
    {
      "rule_code": "RL034",
      "product_code": "PR027",
      "component_name": "Kemeja Lengan Panjang – American Drill",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 130000,
      "max_unit_price": 135000,
      "unit": "pcs",
      "status_rule": "terkunci",
      "notes": "Tarif simulasi kemeja lengan panjang dengan bahan konveksi."
    },
    {
      "rule_code": "RL035",
      "product_code": "PR028",
      "component_name": "Kemeja Summer – Linen",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 150000,
      "max_unit_price": 175000,
      "unit": "pcs",
      "status_rule": "estimasi_pasar",
      "notes": "Acuan eceran kemeja linen pendek Houseofcuff Rp150.000 dan Yobebee Rp150.000–175.000. Dipakai sebagai proksi untuk pesanan custom; komposisi linen dapat berbeda."
    },
    {
      "rule_code": "RL036",
      "product_code": "PR029",
      "component_name": "Kemeja PDH – American Drill",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 100000,
      "max_unit_price": 110000,
      "unit": "pcs",
      "status_rule": "estimasi_pasar",
      "notes": "Paket American Drill minimum 12 pcs: Sarjana Rp115.000 dan Starline Rp125.000, termasuk bordir. Untuk simulasi polos dikurangi asumsi Rp15.000/pcs sesuai jasa bordir KenKonveksi."
    },
    {
      "rule_code": "RL037",
      "product_code": "PR031",
      "component_name": "Kemeja Seragam Hotel – American Drill",
      "service_type": "produksi",
      "material_provider": "konveksi",
      "min_quantity": 12,
      "max_quantity": 99999,
      "min_unit_price": 135000,
      "max_unit_price": 150000,
      "unit": "pcs",
      "status_rule": "estimasi_pasar",
      "notes": "Penawaran Hans Collection untuk Amaroossa Hotels: atasan American Drill Rp135.000 lengan pendek dan Rp150.000 lengan panjang. Asumsi simulasi: bordir pesanan dihitung terpisah."
    }
  ],
  "faqs": [
    {
      "topic": "Minimum pesanan",
      "question": "Berapa minimum pesanan custom?",
      "answer": "Minimum 12 pcs per warna. Ukuran boleh dicampur dalam satu warna."
    },
    {
      "topic": "Stok",
      "question": "Bisa membeli produk yang sudah tersedia?",
      "answer": "Bisa. Jumlah pembelian mengikuti stok yang tersedia."
    },
    {
      "topic": "Waktu produksi",
      "question": "Berapa lama pengerjaannya?",
      "answer": "Untuk pesanan 12 pcs, perkiraannya sekitar dua minggu sejak pesanan disepakati. Tim konveksi akan mengonfirmasi jadwal sesuai antrean."
    },
    {
      "topic": "Pesanan custom",
      "question": "Apa yang perlu disiapkan untuk memesan?",
      "answer": "Siapkan referensi model, jumlah per warna, ukuran, bahan, posisi bordir, dan tenggat. Tim konveksi akan membantu menyepakati sampel dan harga final melalui WhatsApp."
    },
    {
      "topic": "Bordir",
      "question": "Bagaimana biaya bordir dihitung?",
      "answer": "Estimasi jasa bordir Rp15.000/pcs. Biaya file Rp35.000 untuk tiap desain berbeda dan gratis pada pesanan di atas 100 pcs. Tarif jasa akhir mengikuti desain."
    },
    {
      "topic": "Bahan",
      "question": "Bisa membawa kain sendiri?",
      "answer": "Bisa. Sampaikan jenis kain dan jumlah pesanan agar tim konveksi dapat menghitung ongkos produksi."
    },
    {
      "topic": "Harga celana",
      "question": "Berapa perkiraan ongkos produksi untuk model celana pendek atau panjang?",
      "answer": "Untuk model celana pendek atau panjang dengan kain dari pelanggan, perkiraan ongkos produksi sekitar Rp75.000–Rp95.000 per pcs, tergantung modelnya."
    },
    {
      "topic": "Pilihan model",
      "question": "Apakah Shortpants sama dengan Boardshort?",
      "answer": "Boardshort adalah celana pendek khusus aktivitas air yang terbuat dari bahan ringan dan cepat kering dengan pinggang tali serut, sedangkan short pants adalah istilah umum untuk celana pendek kasual harian berbahan kain lebih tebal (seperti katun atau denim) yang umumnya memakai kancing dan resleting."
    }
  ]
};
