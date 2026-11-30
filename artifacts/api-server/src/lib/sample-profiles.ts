import type { NewProfile } from "@workspace/db";
import type { CareerPathId } from "./vocab";

type Person = [string, string, string, string, string, string, string[], string];
const people: Person[] = [
  ["Maya", "SJSU", "MIS", "Senior", "Making healthcare work better with technology", "Build accessible healthcare software as a product manager", ["Bouldering", "Cooking", "Indie music"], "Turning a clinic volunteer project into an app"],
  ["Jordan", "Stanford", "Computer Science", "Junior", "Code with a climate purpose", "Develop software for clean energy systems", ["Trail running", "Chess", "Photography"], "My solar forecasting side project"],
  ["Aisha", "Howard", "Nursing", "Senior", "Care that reaches everyone", "Bring patient-centered design into health technology", ["Cooking", "Poetry", "Volunteering"], "What patient interviews teach you about design"],
  ["Leo", "UC Berkeley", "Graphic Design", "Junior", "Designing things people actually understand", "Make complex financial tools accessible through design", ["Film", "Skateboarding", "Drawing"], "Redesigning a student budgeting app"],
  ["Sofia", "UCLA", "Marketing", "Senior", "Good stories deserve an audience", "Lead community-driven campaigns for sustainable brands", ["Thrifting", "Hiking", "Indie music"], "Growing our campus clothing swap"],
  ["Ethan", "Santa Clara", "Finance", "Analyst · 2 years out", "Numbers with a human side", "Fund affordable housing and community businesses", ["Basketball", "Cooking", "Podcasts"], "How community lending works"],
  ["Priya", "De Anza", "Psychology", "Sophomore", "Curious about how people learn", "Design evidence-based education tools", ["Reading", "Gaming", "Volunteering"], "Helping first-generation students find mentors"],
  ["Noah", "Arizona State", "Mechanical Engineering", "Senior", "Building practical climate solutions", "Engineer affordable electric transportation", ["Cycling", "Woodworking", "Camping"], "Building an electric bike from spare parts"],
  ["Camila", "University of Texas", "Communications", "Junior", "Science needs better storytellers", "Make public health communication more inclusive", ["Dance", "Podcasts", "Cooking"], "Our bilingual health newsletter"],
  ["Miles", "NYU", "Kinesiology", "Trainer · 1 year out", "Movement for every body", "Build adaptive fitness tools for rehabilitation", ["Basketball", "Yoga", "Gaming"], "Accessible strength training"],
  ["Zara", "SJSU", "Computer Science", "Senior", "Small apps, real impact", "Build assistive technology for disabled communities", ["Bouldering", "Gaming", "Drawing"], "My screen-reader-friendly campus map"],
  ["Owen", "Stanford", "Economics", "Junior", "Climate incentives that add up", "Work on carbon markets and clean energy policy", ["Chess", "Hiking", "Reading"], "Evaluating carbon removal projects"],
  ["Nia", "Howard", "Marketing", "Coordinator · 2 years out", "Helping independent creators grow", "Build an ethical creator-focused marketing studio", ["Poetry", "Photography", "Dance"], "Launching a local artist showcase"],
  ["Arjun", "UC Berkeley", "MIS", "Junior", "Better systems for small businesses", "Develop tools that help local shops compete", ["Cooking", "Chess", "Cycling"], "Digitizing inventory for a family grocery"],
  ["Grace", "UCLA", "Nursing", "Nurse · 1 year out", "Bridging bedside care and better tools", "Improve mental health access using digital triage", ["Yoga", "Reading", "Volunteering"], "Where patient intake can be kinder"],
  ["Theo", "Santa Clara", "Mechanical Engineering", "Junior", "Making sustainable products repairable", "Design circular consumer hardware", ["Woodworking", "Surfing", "Photography"], "Our repair cafe on campus"],
  ["Elena", "De Anza", "Graphic Design", "Sophomore", "Visual stories for community causes", "Design inclusive nonprofit campaigns", ["Drawing", "Thrifting", "Film"], "Making bilingual posters for a food bank"],
  ["Kai", "Arizona State", "Psychology", "Senior", "Human behavior meets better products", "Conduct user research for health and wellbeing apps", ["Gaming", "Trail running", "Indie music"], "Studying why people abandon wellness apps"],
  ["Isabel", "University of Texas", "Finance", "Senior", "Finance for a fairer future", "Make financial education approachable to young adults", ["Dance", "Podcasts", "Hiking"], "Running a budgeting workshop"],
  ["Ben", "NYU", "Computer Science", "Developer · 3 years out", "Making music tools for everyone", "Build collaborative software for independent musicians", ["Indie music", "Gaming", "Cooking"], "My open-source audio collaboration tool"],
  ["Amara", "Georgia Tech", "Biomedical Engineering", "Junior", "Better devices, fewer barriers", "Design low-cost rehabilitation devices", ["Basketball", "Drawing", "Volunteering"], "A 3D-printed grip aid prototype"],
  ["Luca", "University of Washington", "Environmental Science", "Senior", "Cities can be greener and fairer", "Create community-led urban climate projects", ["Cycling", "Camping", "Gardening"], "Mapping neighborhood heat islands"],
  ["Riley", "San Francisco State", "Communications", "Associate · 1 year out", "Bringing people into the conversation", "Run community programs for education nonprofits", ["Poetry", "Hiking", "Volunteering"], "Organizing a first-generation career panel"],
  ["Sana", "San Diego State", "Public Health", "Senior", "Prevention starts with listening", "Research food access and community health", ["Cooking", "Gardening", "Podcasts"], "Our student food-access survey"],
  ["Felix", "Purdue", "Industrial Engineering", "Junior", "Less waste in everyday systems", "Optimize sustainable food supply chains", ["Chess", "Camping", "Cooking"], "Reducing waste at campus dining"],
  ["Imani", "Spelman", "Sociology", "Senior", "Community knowledge is expertise", "Build equitable workforce development programs", ["Reading", "Dance", "Volunteering"], "Interviews with career-changing parents"],
  ["Mateo", "Cal Poly", "Architecture", "Junior", "Spaces that include everyone", "Design affordable accessible housing", ["Skateboarding", "Drawing", "Photography"], "An accessible tiny-home concept"],
  ["Lily", "University of Michigan", "Data Science", "Analyst · 2 years out", "Finding stories in messy data", "Apply data science to public health and prevention", ["Trail running", "Reading", "Cooking"], "Visualizing local health disparities"],
  ["Dev", "Rutgers", "Education", "Senior", "Teaching beyond the textbook", "Create playful technology for inclusive classrooms", ["Gaming", "Basketball", "Indie music"], "Teaching fractions through game design"],
  ["Quinn", "Portland State", "Business", "Founder · 3 years out", "Small business, lasting impact", "Grow a repair-and-reuse marketplace", ["Thrifting", "Cycling", "Woodworking"], "Testing a neighborhood tool library"],
  // Phase 6 roster expansion. Appended only: existing rows keep their IDs and
  // the startup top-up matches rows by first name + school + major.
  ["Rosa", "University of New Mexico", "Public Policy", "Senior", "Policy that works on the ground", "Shape rural broadband and digital equity policy", ["Hiking", "Cooking", "Podcasts"], "Surveying internet access in small towns"],
  ["Malik", "Morehouse", "Journalism", "Junior", "Local news still matters", "Report on economic opportunity in Southern cities", ["Basketball", "Photography", "Podcasts"], "Starting a campus data-journalism desk"],
  ["Hana", "University of Illinois", "Information Science", "Senior", "Making information easier to find", "Design search and accessibility tools for libraries", ["Reading", "Bouldering", "Drawing"], "Usability testing our library catalog"],
  ["Tomás", "Florida International University", "Supply Chain Management", "Coordinator · 1 year out", "Getting essentials where they're needed", "Build resilient disaster-relief supply chains", ["Soccer", "Cooking", "Chess"], "Hurricane relief logistics"],
  ["Esther", "Boston University", "Social Work", "Graduate student", "Systems should serve people", "Connect hospital patients with community resources", ["Volunteering", "Yoga", "Poetry"], "Social work inside a hospital"],
  ["Wei", "Carnegie Mellon", "Statistics", "Junior", "Uncertainty, explained plainly", "Make clinical trial results understandable to patients", ["Chess", "Indie music", "Trail running"], "Explaining p-values without jargon"],
  ["Gabriel", "Ohio State", "Agricultural Science", "Senior", "Farming that feeds the future", "Help small farms adopt climate-smart practices", ["Gardening", "Camping", "Cooking"], "Soil sensors on a family farm"],
  ["Noor", "University of Minnesota", "Pharmacy", "PharmD student", "Medication safety for everyone", "Design clearer medication instructions for patients", ["Reading", "Cooking", "Volunteering"], "Rewriting confusing prescription labels"],
  ["Jesse", "Gallaudet University", "Deaf Studies", "Senior", "Access is a design choice", "Advise tech companies on Deaf-accessible products", ["Film", "Drawing", "Hiking"], "Captioning versus true accessibility"],
  ["Leilani", "University of Hawaii at Manoa", "Marine Biology", "Junior", "Protecting reefs with community science", "Lead community-based ocean conservation programs", ["Surfing", "Photography", "Volunteering"], "Training volunteers to monitor reefs"],
  ["Daniel", "Texas A&M", "Civil Engineering", "Engineer · 2 years out", "Infrastructure people can rely on", "Design flood-resilient public infrastructure", ["Cycling", "Woodworking", "Basketball"], "How cities plan for floods"],
  ["Fatima", "Hunter College", "Urban Planning", "Senior", "Streets are for people", "Plan safer, more walkable neighborhoods", ["Cycling", "Photography", "Thrifting"], "Mapping unsafe crosswalks with neighbors"],
  ["Oscar", "Northeastern", "Cybersecurity", "Analyst · 1 year out", "Security that protects real people", "Protect hospitals and nonprofits from cyberattacks", ["Gaming", "Chess", "Trail running"], "Phishing training that actually works"],
  ["Ruby", "University of Colorado Boulder", "Aerospace Engineering", "Junior", "Satellites for the planet", "Build satellites that monitor wildfires and drought", ["Bouldering", "Camping", "Photography"], "Our student CubeSat team"],
  ["Ana", "Miami Dade College", "Hospitality Management", "Sophomore", "Every guest deserves a welcome", "Run an accessible, sustainable boutique hotel", ["Cooking", "Dance", "Travel"], "What front-desk work teaches about people"],
  ["Kwame", "UNC Chapel Hill", "Political Science", "Senior", "Civic participation for everyone", "Build tools that help young people vote and organize", ["Podcasts", "Basketball", "Reading"], "Running a campus voter-registration drive"],
  ["Sienna", "UC San Diego", "Cognitive Science", "Junior", "How minds meet machines", "Design AI tools that support how people actually think", ["Gaming", "Yoga", "Drawing"], "Studying how students use study apps"],
  ["Ayasha", "Haskell Indian Nations University", "Environmental Science", "Senior", "Land knowledge is climate knowledge", "Lead tribal water-quality and land stewardship projects", ["Hiking", "Gardening", "Beadwork"], "Testing water quality with our community"],
  ["Victor", "Emory", "Nutrition Science", "Graduate student", "Food is health", "Design affordable nutrition programs for schools", ["Cooking", "Running", "Podcasts"], "Making school lunches healthier on a budget"],
  ["Mei", "Rice University", "Electrical Engineering", "Senior", "Clean power, smarter grids", "Engineer battery storage for community solar", ["Chess", "Piano", "Hiking"], "Our campus microgrid model"],
  ["Jamal", "Georgia State", "Accounting", "Associate · 2 years out", "Clear books, stronger businesses", "Help minority-owned small businesses access capital", ["Basketball", "Podcasts", "Cooking"], "Bookkeeping for first-time founders"],
  ["Clara", "University of Wisconsin", "Linguistics", "Junior", "Every language deserves technology", "Build speech tools for under-resourced languages", ["Reading", "Indie music", "Hiking"], "Recording endangered language stories"],
  ["Rahul", "University of Maryland", "Game Design", "Senior", "Games that teach without lecturing", "Create learning games for health education", ["Gaming", "Drawing", "Basketball"], "A game that teaches medication schedules"],
  ["Beatriz", "UC Irvine", "Physical Therapy", "DPT student", "Helping people move again", "Bring telehealth physical therapy to rural patients", ["Yoga", "Dance", "Trail running"], "Designing at-home rehab routines"],
  ["Hugo", "Pratt Institute", "Industrial Design", "Junior", "Objects that respect the people using them", "Design accessible kitchen tools for older adults", ["Woodworking", "Drawing", "Thrifting"], "Prototyping easy-grip utensils"],
  ["Tara", "Ohio University", "Film and Media", "Senior", "Documentaries that move people", "Produce documentaries about career changers", ["Film", "Photography", "Podcasts"], "Filming a short doc about night-shift nurses"],
  ["Elijah", "Tuskegee University", "Chemistry", "Junior", "Chemistry for cleaner water", "Develop low-cost water filtration materials", ["Chess", "Gardening", "Basketball"], "Testing filters made from farm waste"],
  ["Paloma", "University of Arizona", "Anthropology", "Senior", "Listening before designing", "Run user research for public services", ["Reading", "Hiking", "Photography"], "Interviewing people about applying for benefits"],
  ["Sean", "Babson College", "Entrepreneurship", "Founder · 1 year out", "Start small, solve something real", "Build a marketplace for refurbished medical equipment", ["Cycling", "Podcasts", "Cooking"], "Validating a startup idea with ten interviews"],
  ["Yara", "Wayne State", "Human Resources", "Specialist · 2 years out", "Workplaces that help people grow", "Design apprenticeships for career changers", ["Dance", "Volunteering", "Reading"], "Hiring people without traditional degrees"],
];

// Career paths for the original rows, keyed first name|school|major. Those
// rows are never edited, so their paths live here instead of on the tuple.
const ORIGINAL_PATHS: Record<string, CareerPathId> = {
  "Maya|SJSU|MIS": "product",
  "Jordan|Stanford|Computer Science": "software",
  "Aisha|Howard|Nursing": "healthcare",
  "Leo|UC Berkeley|Graphic Design": "design",
  "Sofia|UCLA|Marketing": "marketing",
  "Ethan|Santa Clara|Finance": "finance",
  "Priya|De Anza|Psychology": "research",
  "Noah|Arizona State|Mechanical Engineering": "engineering",
  "Camila|University of Texas|Communications": "marketing",
  "Miles|NYU|Kinesiology": "healthcare",
  "Zara|SJSU|Computer Science": "software",
  "Owen|Stanford|Economics": "public_service",
  "Nia|Howard|Marketing": "marketing",
  "Arjun|UC Berkeley|MIS": "erp_crm",
  "Grace|UCLA|Nursing": "healthcare",
  "Theo|Santa Clara|Mechanical Engineering": "engineering",
  "Elena|De Anza|Graphic Design": "design",
  "Kai|Arizona State|Psychology": "ux",
  "Isabel|University of Texas|Finance": "finance",
  "Ben|NYU|Computer Science": "software",
  "Amara|Georgia Tech|Biomedical Engineering": "engineering",
  "Luca|University of Washington|Environmental Science": "public_service",
  "Riley|San Francisco State|Communications": "public_service",
  "Sana|San Diego State|Public Health": "research",
  "Felix|Purdue|Industrial Engineering": "engineering",
  "Imani|Spelman|Sociology": "public_service",
  "Mateo|Cal Poly|Architecture": "design",
  "Lily|University of Michigan|Data Science": "data_analytics",
  "Dev|Rutgers|Education": "education",
  "Quinn|Portland State|Business": "entrepreneurship",
  "Rosa|University of New Mexico|Public Policy": "public_service",
  "Malik|Morehouse|Journalism": "research",
  "Hana|University of Illinois|Information Science": "ux",
  "Tomás|Florida International University|Supply Chain Management": "public_service",
  "Esther|Boston University|Social Work": "healthcare",
  "Wei|Carnegie Mellon|Statistics": "research",
  "Gabriel|Ohio State|Agricultural Science": "research",
  "Noor|University of Minnesota|Pharmacy": "healthcare",
  "Jesse|Gallaudet University|Deaf Studies": "consulting",
  "Leilani|University of Hawaii at Manoa|Marine Biology": "public_service",
  "Daniel|Texas A&M|Civil Engineering": "engineering",
  "Fatima|Hunter College|Urban Planning": "public_service",
  "Oscar|Northeastern|Cybersecurity": "cybersecurity",
  "Ruby|University of Colorado Boulder|Aerospace Engineering": "engineering",
  "Ana|Miami Dade College|Hospitality Management": "entrepreneurship",
  "Kwame|UNC Chapel Hill|Political Science": "public_service",
  "Sienna|UC San Diego|Cognitive Science": "ux",
  "Ayasha|Haskell Indian Nations University|Environmental Science": "public_service",
  "Victor|Emory|Nutrition Science": "healthcare",
  "Mei|Rice University|Electrical Engineering": "engineering",
  "Jamal|Georgia State|Accounting": "finance",
  "Clara|University of Wisconsin|Linguistics": "research",
  "Rahul|University of Maryland|Game Design": "design",
  "Beatriz|UC Irvine|Physical Therapy": "healthcare",
  "Hugo|Pratt Institute|Industrial Design": "design",
  "Tara|Ohio University|Film and Media": "design",
  "Elijah|Tuskegee University|Chemistry": "research",
  "Paloma|University of Arizona|Anthropology": "ux",
  "Sean|Babson College|Entrepreneurship": "entrepreneurship",
  "Yara|Wayne State|Human Resources": "education",
};

// Roster growth for user testing. Appended only, with each row's career path
// as the 9th element: a deep MIS cluster across MIS career paths, its
// neighboring majors, then a second person for many other majors.
type PathedPerson = [...Person, CareerPathId];
const morePeople: PathedPerson[] = [
  // MIS
  ["Daniela", "SJSU", "MIS", "Junior", "Translating between business and tech teams", "Become a business analyst who writes requirements engineers actually like", ["Gym", "Baking", "Indie music"], "Mapping a messy approval process into a clean workflow", "business_analyst"],
  ["Marcus", "SJSU", "MIS", "Senior", "Came in undecided, found my lane in systems", "Start as a technology consultant helping mid-size companies modernize", ["Basketball", "Greek life", "Podcasts"], "Being an undecided MIS major and how one case competition changed that", "consulting"],
  ["Priyanka", "Arizona State", "MIS", "Analyst · 1 year out", "Dashboards that people actually open", "Grow from reporting analyst to analytics lead in retail", ["Board games", "Yoga", "Baking"], "Learning SQL and Tableau on the job", "data_analytics"],
  ["Tyler", "Texas A&M", "MIS", "Senior", "Curious about how companies get hacked", "Work in a security operations center and grow into incident response", ["Gaming", "Gym", "Anime"], "Studying for my first security certification", "cybersecurity"],
  ["Kayla", "Georgia State", "Management Information Systems", "Coordinator · 2 years out", "Keeping tech projects on schedule", "Become a certified IT project manager leading system rollouts", ["Faith community", "Volleyball", "Cooking"], "Running standups for a team that has been there for decades", "it_project_management"],
  ["Andre", "University of Arizona", "MIS", "Junior", "Salesforce nerd in training", "Become a Salesforce administrator and later a CRM architect", ["Basketball", "Music production", "Board games"], "Earning a Salesforce admin certification as a student", "erp_crm"],
  ["Mia", "UC Irvine", "MIS", "Senior", "Found my fit in user experience", "Move into UX research at a consumer tech company", ["Drawing", "Thrifting", "Fashion"], "I wasn't sure MIS was for me until usability testing clicked", "ux"],
  ["Jason", "Purdue", "MIS", "Sales Engineer · 1 year out", "Demos that solve real problems", "Grow into a senior sales engineer for cloud software", ["Tennis", "Intramural sports", "Travel"], "What a sales engineer actually does all day", "sales_engineering"],
  ["Leah", "Indiana University", "MIS", "Sophomore", "Still choosing, but I love solving problems", "Try internships in analytics and business analysis before I commit", ["Swimming", "Writing", "Greek life"], "Being not sure which MIS path to pick, and how I'm testing options", "business_analyst"],
  ["Carlos", "Florida International University", "MIS", "Senior", "ERP systems keep the world running", "Join an SAP implementation team at a consulting firm", ["Soccer", "Gym", "Music production"], "My internship configuring SAP for a food distributor", "erp_crm"],
  ["Hannah", "University of Minnesota", "MIS", "Product Analyst · 1 year out", "From help desk to product", "Become a product manager for workplace software", ["Baking", "Board games", "Hiking"], "Moving from IT support into a product role", "product"],
  ["Jin", "University of Washington", "Management Information Systems", "Junior", "Turning data into decisions", "Become a data analyst at a healthcare company", ["Tennis", "Anime", "Piano"], "Cleaning hospital scheduling data for a class project", "data_analytics"],
  ["Olivia", "Ohio State", "MIS", "Consultant · 2 years out", "Technology consulting with people first", "Lead digital transformation projects for public agencies", ["Running", "Faith community", "Travel"], "What first-year consultants actually do", "consulting"],
  ["Brandon", "Rutgers", "MIS", "Senior", "Protecting small businesses online", "Become a security analyst focused on cloud systems", ["Volleyball", "Gaming", "Intramural sports"], "Building a home lab to practice security", "cybersecurity"],
  ["Gabriela", "University of Texas", "Management Information Systems", "Junior", "Making launches less chaotic", "Manage IT projects for a hospital system", ["Dance", "Greek life", "Fashion"], "Leading my student org's website rebuild", "it_project_management"],
  // Computer Science
  ["Ahmed", "Arizona State", "Computer Science", "Junior", "Backend systems that hold up", "Become a backend engineer at a fintech company", ["Gym", "Anime", "Chess"], "My first internship on a payments team", "software"],
  ["Chloe", "University of Michigan", "Computer Science", "Senior", "Software for classrooms", "Build learning software as a full-stack engineer", ["Board games", "Writing", "Swimming"], "Teaching kids to code at a public library", "software"],
  ["Diego", "Cal Poly", "Computer Science", "Engineer · 1 year out", "Shipping mobile apps people keep", "Grow into a mobile engineering lead", ["Soccer", "Music production", "Skateboarding"], "Turning an internship into a return offer", "software"],
  // Information Science
  ["Naomi", "University of Washington", "Information Science", "Junior", "Information should be easy to trust", "Do UX research on search and recommendation products", ["Reading", "Baking", "Tennis"], "Running card-sorting studies with classmates", "ux"],
  ["Patrick", "University of Maryland", "Information Science", "Senior", "Open data, cleaned up", "Become a data analyst for a city government", ["Board games", "Cycling", "Writing"], "Cleaning up messy open city data", "data_analytics"],
  ["Lucia", "University of Michigan", "Information Science", "Sophomore", "Designing for how people search", "Become a UX designer for nonprofits", ["Drawing", "Fashion", "Volunteering"], "Redesigning a food bank's sign-up page", "ux"],
  ["Samuel", "University of Illinois", "Information Science", "Analyst · 2 years out", "Systems that connect teams", "Become a business analyst in healthcare IT", ["Basketball", "Faith community", "Podcasts"], "Writing user stories for an electronic records rollout", "business_analyst"],
  ["Ivy", "Syracuse University", "Information Science", "Senior", "Product thinking with an information lens", "Become an associate product manager", ["Anime", "Writing", "Yoga"], "Running my first product discovery interviews", "product"],
  // Data Science
  ["Rohan", "UC San Diego", "Data Science", "Junior", "Models with real-world stakes", "Build forecasting models for clean energy companies", ["Tennis", "Chess", "Hiking"], "Forecasting campus energy use", "data_analytics"],
  ["Emily", "UC Berkeley", "Data Science", "Senior", "Sports stats, but make it useful", "Work in sports analytics for a pro team", ["Basketball", "Intramural sports", "Podcasts"], "Building a player-performance dashboard", "data_analytics"],
  ["Kofi", "Georgia Tech", "Data Science", "Data Scientist · 1 year out", "Fairer algorithms", "Research bias in lending and hiring models", ["Soccer", "Reading", "Music production"], "Auditing a credit model for bias", "research"],
  ["Valeria", "University of Texas", "Data Science", "Sophomore", "Learning to ask better questions of data", "Become a marketing analyst at a consumer brand", ["Dance", "Baking", "Thrifting"], "Surviving my first Kaggle competition", "data_analytics"],
  ["Nathan", "Purdue", "Data Science", "Senior", "Machine learning for farms", "Build machine learning tools for agriculture", ["Camping", "Gaming", "Gym"], "Predicting crop yields from satellite images", "software"],
  // Business
  ["Jasmine", "SJSU", "Business", "Junior", "Operations that run smoothly", "Become an operations consultant", ["Greek life", "Volleyball", "Baking"], "Case competitions as a first-timer", "consulting"],
  ["Logan", "Indiana University", "Business", "Senior", "Helping local shops grow", "Start a business that helps restaurants go digital", ["Entrepreneurship club", "Gym", "Cooking"], "Pitching at a campus startup weekend", "entrepreneurship"],
  ["Aaliyah", "Howard", "Business", "Associate · 1 year out", "Strategy with purpose", "Grow into a strategy consultant for mission-driven organizations", ["Faith community", "Writing", "Dance"], "Life as a first-year strategy associate", "consulting"],
  ["Henry", "Babson College", "Business", "Sophomore", "Learning by building", "Run a consumer product company", ["Entrepreneurship club", "Tennis", "Fashion"], "Selling handmade goods at campus markets", "entrepreneurship"],
  ["Mariana", "Santa Clara", "Business", "Senior", "Telling the story behind software", "Lead product marketing at a software company", ["Swimming", "Greek life", "Travel"], "Landing a product marketing internship", "marketing"],
  // Accounting
  ["Kevin", "SJSU", "Accounting", "Senior", "Audit is detective work", "Become a CPA working in IT audit", ["Gym", "Board games", "Basketball"], "Why IT audit sits between accounting and MIS", "finance"],
  ["Destiny", "Georgia State", "Accounting", "Junior", "Taxes, made less scary", "Run a free tax clinic for students and families", ["Faith community", "Volunteering", "Baking"], "Volunteering at a free tax prep site", "finance"],
  ["Eli", "Ohio State", "Accounting", "Staff Accountant · 1 year out", "Close the books, open doors", "Move into forensic accounting", ["Swimming", "Reading", "Chess"], "Studying for the CPA exam while working", "finance"],
  ["Sara", "University of Illinois", "Accounting", "Senior", "Accounting systems nerd", "Implement ERP finance modules as a consultant", ["Greek life", "Tennis", "Writing"], "How accountants end up in ERP consulting", "erp_crm"],
  ["Michael", "Florida International University", "Accounting", "Sophomore", "Numbers for nonprofits", "Become a finance director at a nonprofit", ["Soccer", "Volunteering", "Travel"], "Keeping my student club's budget honest", "finance"],
  // Finance
  ["Alex", "NYU", "Finance", "Analyst · 1 year out", "Investing with a long view", "Grow into sustainable investing", ["Running", "Tennis", "Podcasts"], "What the first year as an analyst looks like", "finance"],
  ["Hailey", "Indiana University", "Finance", "Junior", "Fintech curious", "Work on fintech products that help people save", ["Greek life", "Gym", "Fashion"], "Comparing banking and fintech internships", "product"],
  ["Omar", "University of Minnesota", "Finance", "Senior", "Credit unions for everyone", "Build community lending programs", ["Soccer", "Faith community", "Cooking"], "How credit unions differ from banks", "finance"],
  ["Julia", "Boston University", "Finance", "Senior", "Corporate finance meets data", "Become a financial planning and analysis analyst", ["Swimming", "Baking", "Piano"], "Building a three-statement model from scratch", "finance"],
  // Marketing
  ["Bianca", "SJSU", "Marketing", "Junior", "Brands built on community", "Run social media for consumer brands", ["Fashion", "Dance", "Thrifting"], "Growing my club's following from zero", "marketing"],
  ["Jake", "University of Arizona", "Marketing", "Coordinator · 1 year out", "Marketing with the numbers to back it", "Lead marketing analytics for an ecommerce brand", ["Intramural sports", "Gym", "Podcasts"], "A/B testing email campaigns", "marketing"],
  ["Rina", "UC Irvine", "Marketing", "Senior", "Games deserve great launches", "Market indie video games", ["Anime", "Gaming", "Music production"], "Launching a student-made game", "marketing"],
  // Nursing
  ["Tanya", "SJSU", "Nursing", "Senior", "Nursing meets informatics", "Become a nurse informaticist improving hospital systems", ["Faith community", "Yoga", "Baking"], "Why nurses should help design health records", "healthcare"],
  ["Joseph", "University of Michigan", "Nursing", "Nurse · 2 years out", "ER nights, steady hands", "Become a nurse practitioner", ["Running", "Board games", "Swimming"], "Working night shifts in the emergency room", "healthcare"],
  ["Fiona", "Arizona State", "Nursing", "Junior", "Care in rural places", "Work in rural community health", ["Hiking", "Volleyball", "Writing"], "Clinical rotations in small towns", "healthcare"],
  // Psychology
  ["Lauren", "SJSU", "Psychology", "Senior", "Why people click", "Become a UX researcher at a tech company", ["Writing", "Yoga", "Indie music"], "Running my first usability study", "ux"],
  ["Marco", "Ohio State", "Psychology", "Junior", "Minds at work", "Study what makes teams work well as an organizational psychologist", ["Volleyball", "Board games", "Podcasts"], "Surveying student employees about burnout", "research"],
  ["Asha", "University of Maryland", "Psychology", "Research Assistant · 1 year out", "Teen mental health, taken seriously", "Research digital mental health tools for teens", ["Anime", "Poetry", "Swimming"], "Working in a clinical research lab", "research"],
  // Mechanical Engineering
  ["Ryan", "Purdue", "Mechanical Engineering", "Senior", "Engines to electric", "Design electric drivetrains", ["Intramural sports", "Woodworking", "Gym"], "Our Formula SAE electric car", "engineering"],
  ["Adriana", "Georgia Tech", "Mechanical Engineering", "Engineer · 1 year out", "Robots on the factory floor", "Design safer collaborative robots", ["Soccer", "Piano", "Camping"], "Going from co-op to full-time", "engineering"],
  ["Ken", "Cal Poly", "Mechanical Engineering", "Junior", "Gear that lasts", "Design outdoor gear that can be repaired", ["Surfing", "Skateboarding", "Music production"], "Prototyping a repairable surfboard fin", "engineering"],
  // Communications
  ["Brianna", "Howard", "Communications", "Senior", "Stories that build trust", "Lead communications for a health nonprofit", ["Faith community", "Writing", "Dance"], "Running my church's social media", "marketing"],
  ["Liam", "San Francisco State", "Communications", "Associate · 1 year out", "Explaining tech to everyone", "Grow into public relations for tech startups", ["Podcasts", "Tennis", "Film"], "Pitching stories to reporters", "marketing"],
  ["Selena", "University of Texas", "Communications", "Junior", "Campus voice, bigger mic", "Work in brand communications for fashion", ["Greek life", "Fashion", "Photography"], "Running PR for my sorority's philanthropy week", "marketing"],
  // Biology
  ["Zoe", "UC Davis", "Biology", "Senior", "Plants under pressure", "Research drought-resistant crops", ["Gardening", "Hiking", "Baking"], "Working in a plant genetics lab", "research"],
  ["Isaiah", "Morehouse", "Biology", "Junior", "Pre-med with a community focus", "Become a family doctor in my hometown", ["Basketball", "Faith community", "Piano"], "Balancing pre-med classes and work", "healthcare"],
  ["Anika", "University of Washington", "Biology", "Research Tech · 1 year out", "Biotech from the bench", "Grow into a biotech research scientist", ["Bouldering", "Board games", "Writing"], "What lab work is like after graduation", "research"],
  ["Mason", "Texas A&M", "Biology", "Senior", "Animals and the people who care for them", "Become a large-animal veterinarian", ["Camping", "Intramural sports", "Gym"], "Shadowing a rural vet", "healthcare"],
  // A second person for many other majors
  ["Yusuf", "Rutgers", "Economics", "Senior", "The economics of everyday choices", "Become an economic consultant", ["Chess", "Writing", "Soccer"], "My behavioral economics research on saving", "consulting"],
  ["Tessa", "SJSU", "Cybersecurity", "Junior", "Breaking things to make them safer", "Become a penetration tester", ["Gaming", "Bouldering", "Anime"], "Capture-the-flag competitions for beginners", "cybersecurity"],
  ["Arturo", "UC Davis", "Statistics", "Senior", "Counting what counts", "Become a biostatistician", ["Board games", "Running", "Gardening"], "Designing a survey on farmworker health", "research"],
  ["Nadia", "University of Arizona", "Entrepreneurship", "Junior", "Founder of a tiny snack brand", "Grow a food startup into grocery stores", ["Entrepreneurship club", "Baking", "Fashion"], "Selling at farmers markets", "entrepreneurship"],
  ["Brian", "Arizona State", "Supply Chain Management", "Analyst · 1 year out", "Logistics with data", "Become a supply chain analyst at a chip maker", ["Intramural sports", "Gym", "Travel"], "What a supply chain analyst does day to day", "business_analyst"],
  ["Monica", "Texas A&M", "Human Resources", "Senior", "People, process and systems", "Work on HR systems like Workday", ["Faith community", "Volleyball", "Reading"], "Why HR needs tech skills", "erp_crm"],
  ["Trevor", "UC Davis", "Kinesiology", "Junior", "Athletes recover smarter", "Become a sports physical therapist", ["Gym", "Swimming", "Basketball"], "Working with our athletic training staff", "healthcare"],
  ["Lena", "Emory", "Public Health", "Graduate student", "Data for healthier communities", "Become an epidemiologist", ["Running", "Writing", "Volunteering"], "Tracking flu season with wastewater data", "research"],
  ["Chris", "Georgia Tech", "Industrial Engineering", "Engineer · 2 years out", "Less waiting in hospitals", "Lead process improvement for hospitals", ["Intramural sports", "Board games", "Cycling"], "Cutting ER wait times with simulation", "engineering"],
  ["Keisha", "Temple University", "Sociology", "Senior", "Neighborhoods tell stories", "Lead community research for a foundation", ["Faith community", "Poetry", "Volunteering"], "Collecting oral histories on my block", "public_service"],
  ["Andres", "University of Texas", "Architecture", "Junior", "Housing that handles the heat", "Design climate-resilient housing", ["Drawing", "Skateboarding", "Travel"], "Passive cooling in desert homes", "design"],
  ["Morgan", "San Diego State", "Education", "Senior", "Teaching with technology", "Become an instructional designer", ["Board games", "Writing", "Volleyball"], "Designing online lessons that hold attention", "education"],
  ["Elliot", "Georgetown University", "Public Policy", "Graduate student", "Tech policy for people", "Work on consumer privacy policy", ["Tennis", "Podcasts", "Reading"], "Comparing state privacy laws", "public_service"],
  ["Pilar", "Northwestern University", "Journalism", "Junior", "Data stories with heart", "Become a data journalist", ["Writing", "Photography", "Swimming"], "Digging through public records", "research"],
  ["Dakota", "University of New Mexico", "Social Work", "Senior", "Family support with care", "Support tribal youth programs", ["Beadwork", "Hiking", "Volunteering"], "Youth mentoring in my community", "public_service"],
  ["Hector", "Cal Poly", "Civil Engineering", "Senior", "Water for growing towns", "Design water infrastructure for small cities", ["Camping", "Soccer", "Woodworking"], "Our senior project on stormwater reuse", "engineering"],
  ["June", "Portland State", "Urban Planning", "Planner · 1 year out", "Transit that shows up", "Plan better bus networks", ["Cycling", "Board games", "Indie music"], "Redrawing a bus route with riders", "public_service"],
  ["Marisol", "UNLV", "Hospitality Management", "Junior", "Events that run like clockwork", "Run event marketing for a hotel group", ["Dance", "Travel", "Fashion"], "Working my first big convention", "marketing"],
  ["Caleb", "University of Georgia", "Political Science", "Senior", "Local government matters", "Work in city government", ["Faith community", "Podcasts", "Basketball"], "Interning at city hall", "public_service"],
  ["Lin", "UC Berkeley", "Cognitive Science", "Junior", "Attention is a design problem", "Become a UX researcher for productivity tools", ["Anime", "Piano", "Yoga"], "Running an eye-tracking study", "ux"],
  ["Samir", "University of Michigan", "Electrical Engineering", "Engineer · 1 year out", "Chips that sip power", "Design low-power chips for wearables", ["Music production", "Chess", "Swimming"], "Going from class projects to chip design", "engineering"],
  ["Robin", "DePaul University", "Game Design", "Junior", "Cozy games with heart", "Design narrative games", ["Anime", "Writing", "Board games"], "Writing branching dialogue", "design"],
  ["Oliver", "Chapman University", "Film and Media", "Senior", "Editing is storytelling", "Edit documentaries", ["Film", "Music production", "Surfing"], "Cutting a short doc in a weekend", "design"],
  ["Freya", "Rhode Island School of Design", "Industrial Design", "Senior", "Products for small hands", "Design toys that teach", ["Drawing", "Woodworking", "Baking"], "Testing toy prototypes with kids", "design"],
  ["Darius", "Northeastern", "Physical Therapy", "DPT student", "Getting athletes back in the game", "Become a sports physical therapist", ["Gym", "Basketball", "Intramural sports"], "Clinical rotations in sports medicine", "healthcare"],
  ["Camille", "University of Wisconsin", "Nutrition Science", "Senior", "Food that fits your culture", "Become a registered dietitian", ["Cooking", "Baking", "Gardening"], "Culturally grounded meal plans", "healthcare"],
  ["Ibrahim", "University of Houston", "Chemistry", "Junior", "Greener plastics", "Research recyclable polymers", ["Chess", "Soccer", "Reading"], "Undergrad research in a polymer lab", "research"],
  ["Winona", "University of New Mexico", "Anthropology", "Senior", "Culture shapes technology", "Do UX research with tribal communities", ["Beadwork", "Hiking", "Photography"], "Community-led research methods", "ux"],
  ["Mateus", "University of Arizona", "Linguistics", "Graduate student", "Teaching computers new languages", "Become a computational linguist", ["Reading", "Travel", "Piano"], "Building a speech dataset", "software"],
];

const pathByKey = new Map<string, CareerPathId>([
  ...Object.entries(ORIGINAL_PATHS),
  ...morePeople.map(([first_name, school, major, , , , , , path]) => [`${first_name}|${school}|${major}`, path] as const),
]);

/** Career path of a sample person, keyed by first name + school + major. */
export function careerPathOf(p: { first_name: string; school: string; major: string }): CareerPathId {
  const path = pathByKey.get(`${p.first_name}|${p.school}|${p.major}`);
  if (!path) throw new Error(`No career path for sample profile ${p.first_name} (${p.school}, ${p.major})`);
  return path;
}

/**
 * A profile as the API emits it: career_path is always computed at read time
 * (never stored), so old swipe snapshots and every response agree. A row that
 * is not on the roster falls back to "exploring" instead of failing the request.
 */
export function withCareerPath<T extends { first_name: string; school: string; major: string }>(row: T): T & { career_path: CareerPathId } {
  let career_path: CareerPathId;
  try { career_path = careerPathOf(row); } catch { career_path = "exploring"; }
  return { ...row, career_path };
}

export const sampleProfiles: NewProfile[] = [...people, ...morePeople].map(([first_name, school, major, year, headline, career_goals, interests, ask_me_about]) => ({
  first_name, school, major, year, headline, career_goals, interests, ask_me_about, is_sample: true,
}));
