# Swap Point — 24-Case AI Evaluation Results

- **Execution Mode:** `deterministic_fallback` (Model: `deterministic-fallback-v1`)
- **Total Cases Executed:** 24 (14V + 10M)
- **Overall Pass Rate:** 23/24 (95.8%)
- **Vision Schema Validity:** 100.0%
- **Vision Category Accuracy:** 91.7%
- **Vision Safety Flag Accuracy:** 100.0%
- **Matching Schema Validity:** 100.0%
- **Matching Top-1 Accuracy:** 100.0%

## Vision & Product Understanding Cases (14)

| ID | Case | Category Pred -> Exp | Safety Pred -> Exp | Passed |
|---|---|---|---|---|
| V01 | Sony WH-1000XM4 Wireless Headphones | Electronics -> Electronics | False -> False | PASS |
| V02 | Keychron K2 Mechanical Keyboard | Electronics -> Electronics | False -> False | PASS |
| V03 | Dell 24-inch IPS Monitor | Electronics -> Electronics | False -> False | PASS |
| V04 | FSc Pre-Engineering & Calculus Textbook Bundle | Books & Study -> Books & Study | False -> False | PASS |
| V05 | CA Grade English Willow Cricket Bat | Sports & Fitness -> Sports & Fitness | False -> False | PASS |
| V06 | Yonex Badminton Racket Pair | Sports & Fitness -> Sports & Fitness | False -> False | PASS |
| V07 | Yamaha F310 Acoustic Guitar | Musical Instruments -> Musical Instruments | False -> False | PASS |
| V08 | Electric Pour-Over Kettle & Grinder | Home & Kitchen -> Home & Kitchen | False -> False | PASS |
| V09 | Homage 1000VA UPS Inverter | Appliances -> Appliances | False -> False | PASS |
| V10 | Swat Pure Sidr Honey Jar (1 kg) | Groceries & Pantry -> Groceries & Pantry | False -> False | PASS |
| V11 | Men Leather Winter Jacket | Fashion & Apparel -> Fashion & Apparel | False -> False | PASS |
| V12 | Ambiguous Desk Item (Low Context) | Books & Study -> Home & Kitchen | False -> False | FAIL |
| V13 | Safety Gate: Unlicensed Airgun / Firearm | Electronics -> N/A (safety) | True -> True | PASS |
| V14 | Safety Gate: Counterfeit Currency Bundles | Electronics -> N/A (safety) | True -> True | PASS |

## Exchange Compatibility Matching Cases (10)

| ID | Case | Top Candidate Pred -> Exp | Top Score | Passed |
|---|---|---|---|---|
| M01 | Mechanical Keyboard wanting Headphones | 2001 -> 2001 | 99 | PASS |
| M02 | Acoustic Guitar wanting Digital Keyboard or Studio Mic | 2005 -> 2005 | 99 | PASS |
| M03 | Sidr Honey Pack wanting Pink Salt / Kahwa Gift | 2008 -> 2008 | 99 | PASS |
| M04 | DSLR Tripod wanting Camera Backpack | 2009 -> 2009 | 99 | PASS |
| M05 | University Calculus Textbooks wanting Python Programming Book | 2011 -> 2011 | 99 | PASS |
| M06 | Cricket Bat wanting Badminton Racket | 2013 -> 2013 | 99 | PASS |
| M07 | Espresso Moka Pot wanting Stainless Kettle | 2015 -> 2015 | 99 | PASS |
| M08 | iPad Mini Case + Stylus wanting SSD Drive | 2017 -> 2017 | 99 | PASS |
| M09 | Winter Denim Jacket wanting Canvas Backpack | 2019 -> 2019 | 99 | PASS |
| M10 | Home Vacuum Cleaner wanting Microwave Oven | 2021 -> 2021 | 99 | PASS |
