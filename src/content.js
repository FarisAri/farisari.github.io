// All the text, links and images on the site live in this file.
// To hide or show a page, change "hidden" for it in pages.json.

import avatar from './static/avatar.webp';
import aboutImage from './static/about.webp';
import geometryImage from './static/geometry.webp';
import kallikoreImage from './static/kallikore.gif';
import sketch1 from './static/sketch1.svg';
import sketch2 from './static/sketch2.svg';
import sketch3 from './static/sketch3.svg';
import sketch4 from './static/sketch4.svg';

const content = {
	// Shown on the home page, the side menu and the browser tab.
	name: "Faris Ari",
	location: "Corvallis, OR",
	email: "arif@oregonstate.edu",
	avatar: avatar,

	// Icons on the home page. Remove a line to hide that icon.
	links: {
		github: "https://github.com/farisari",
		linkedin: "https://www.linkedin.com/in/farisari/",
	},

	home: {
		tagline: "I study Electrical and Computer Engineering and Mathematics at Oregon State University.",
		// A second, smaller line. Set it to "" to hide it.
		now: "This year I'm also grading Discrete Mathematics and working at the Ettihad Cultural Center.",
		// The last day to show it, as year-month-day, so that "this year" doesn't go stale. Leave it out to always show the line.
		nowUntil: "2027-06-30",
		// The line under the spinning surface, which leads to the Geometry page.
		featured: {
			to: "/geometry",
			text: "A geodesic, the straightest path there is on a curved surface. Drag to turn it, tap to start a new one.",
			label: "Explore more in Curvature Cabinet",
		},
		// The line next to each page name. Coursework and Reading fill themselves in
		// from the lists below; the text here is what they show if there is nothing current.
		notes: {
			"/about": "My studies, interests, and hobbies",
			"/coursework": "Courses I've taken, term by term",
			"/projects": "Things I've built",
			"/reading": "Books, articles, and papers",
			"/lab": "Signals, circuits, and graphs",
			"/chess": "Watch my games, solve my mates",
			"/cube": "A timer, scrambles, and a solver",
			"/geometry": "Curved surfaces in 3D, live",
			"/resume": "Experience, projects, and skills",
			"/sketches": "Selected sketches",
		},
	},

	about: {
		greeting: "Hi there! 👋",
		paragraphs: [
			"I am Faris Ari, a student at Oregon State University pursuing a double degree in Electrical and Computer Engineering and Mathematics, with a minor in Computer Science.",
			// A paragraph can also be a list of pieces; { text, to } is a link to a page on this site.
			["In my free time, I enjoy ", { text: "chess", to: "/chess" }, ", ", { text: "speedcubing", to: "/cube" }, ", and basketball."],
			["I am interested in ", { text: "pure math", to: "/geometry" }, " and in the intersections of ECE, math, and CS, such as ", { text: "algorithms", to: "/lab#mst" }, ", AI/ML, ", { text: "computer networking", to: "/lab#routing" }, ", and other related fields."],
		],
		// Under the text is a "Right now" list. It fills itself in from the jobs on the
		// resume that end in "Present", the coursework terms and the reading list. Set this to "" to hide it.
		nowTitle: "Right now",
		image: aboutImage,
		imageAlt: "Faris smiling and giving a thumbs up next to a white llama",
	},

	// The Chess page (linked from About) loads games for this chess.com account.
	chess: {
		username: "eudoxusOne",
	},

	// The Lab page. The demos are in src/lab.
	lab: {
		title: "Lab",
		intro: "Some of what I study, turned into things you can play with: signals, matrices, circuits, graphs, and networks.",
		fourier: {
			title: "Draw with circles",
			course: "ECE 200", // only needed when coursework.demos has no link here
			text: "Draw any shape in one stroke, or pick one. The discrete Fourier transform splits it into circles, each turning at its own steady speed, and together they draw it again. Use fewer circles to see what gets lost.",
		},
		sampling: {
			title: "Hear a sampled tone",
			text: "Computers store sound as samples, thousands of them a second. Take too few, and a high tone comes back as a lower one. Move the sliders to see it, and press a button to hear it.",
		},
		matrix: {
			title: "What a matrix does",
			text: "A 2×2 matrix moves the whole plane at once. Its columns say where the two arrows land, and everything else follows. Drag the arrows, or type your own numbers.",
		},
		field: {
			title: "Follow the field",
			text: "A vector field puts an arrow at every point, and these particles go where the arrows say. Move the paddle wheel around to feel the field at one point, or write a field of your own.",
		},
		circuit: {
			title: "RLC circuit",
			text: "When the switch closes, the capacitor charges. The inductor makes it overshoot and swing, and the resistor calms it down. Move the sliders to change how the voltage and the current settle.",
		},
		alu: {
			title: "8-bit ALU",
			text: "The part of a processor that does the arithmetic. I helped build one in SystemVerilog and ran it on an FPGA; this is a small version for the browser. Flip the bits or type a number, and pick an operation.",
		},
		mst: {
			title: "Minimum spanning tree",
			text: "The shortest way to connect every point. Kruskal's algorithm takes the shortest line left, and skips it if it would close a loop. Prim's algorithm grows one tree, always by the shortest line out of it. Tap the board to add a point, drag a point to move it, or tap one to remove it.",
		},
		routing: {
			title: "Finding a route",
			text: "Routers send packets along the cheapest route, found with Dijkstra's algorithm. The numbers are what each link costs. Cut a link or change its cost, and watch the network find another way.",
		},
	},

	cube: {
		title: "Cube",
		intro: "A 3×3 timer with scrambles like the ones at competitions. Scramble with white on top and green in front, then race yourself.",
		letters: "Each letter is a side to turn: R is right, L is left, U is up, D is down, F is front, and B is back. R alone means a quarter turn, clockwise as you look straight at that side. R’ goes the other way, and R2 is a half turn. Keep white on top and green in front the whole time.",
		solver: {
			title: "Solve your cube",
			text: "Stuck on one? Hold it with white on top and green in front, and paint in what you see. Your browser finds a short solution, usually about 20 moves.",
		},
	},

	// The Geometry page. The app itself is public/curvature-cabinet/index.html.
	geometry: {
		title: "Curvature Cabinet",
		intro: "An interactive 3D lab for differential geometry. Slide the brass pin over a surface and watch its curvature, geodesics, and parallel transport update live.",
		app: "/curvature-cabinet/",
		// The parts of the app, listed under the picture on phones: [name, address after the #, text].
		parts: [
			["Curvature", "curvature", "How much a surface bends at one point, in every direction."],
			["Geodesics", "geodesics", "Paths that never steer left or right."],
			["Transport", "transport", "Carry an arrow around a loop, and it comes home turned."],
			["Gauss map", "gauss", "Send every point to the tip of its normal, and the surface lands on a sphere."],
			["Curves", "curves", "How sharply a curve bends, and how fast it leaves its plane."],
		],
		github: "https://github.com/FarisAri/Curvature-Cabinet",
		image: geometryImage,
		imageAlt: "A torus colored by its curvature, with a brass pin and arrows showing how it bends",
	},

	coursework: {
		// The filter buttons. Anything else goes under "Other".
		subjects: { MTH: "Math", ECE: "ECE", CS: "CS", PH: "Physics" },
		school: "Courses at Oregon State University, newest first.",
		// Courses with something to play with on this site.
		demos: {
			"MTH 231": "/lab#mst",
			"ECE 200": "/lab#sampling",
			"ECE 201": "/lab#circuit",
			"ECE 204": "/lab#alu",
			"MTH 255": "/lab#field",
			"MTH 256": "/lab#circuit",
			"MTH 341": "/lab#matrix",
			"MTH 342": "/lab#matrix",
			"CS 325": "/lab#mst",
			"ECE 372": "/lab#routing",
			"MTH 434": "/geometry",
		},
		// The picture under the terms, of which courses build on which.
		map: {
			title: "How they build on each other",
			text: "A line runs from a course to the ones that build on it, going by the prerequisites in the Oregon State catalog.",
			// Each course and the ones it needs first, from catalog.oregonstate.edu. Where the catalog accepts
			// one of several, this has the one taken. (For PH 213 it only recommends PH 212.)
			builds: {
				"ENGR 103": ["ENGR 102"],
				"CS 162": ["ENGR 103"],
				"CS 261": ["CS 162", "MTH 231"],
				"CS 274": ["CS 162"],
				"CS 325": ["CS 261", "MTH 231"],
				"ECE 202": ["ECE 201"],
				"ECE 204": ["MTH 231"],
				"ECE 372": ["CS 261"],
				"MTH 255": ["MTH 254"],
				"MTH 256": ["MTH 254"],
				"MTH 311": ["MTH 254", "MTH 310"],
				"MTH 341": ["MTH 254"],
				"MTH 342": ["MTH 341"],
				"MTH 434": ["MTH 255", "MTH 342"],
				"PH 212": ["PH 211"],
				"PH 213": ["PH 212"],
			},
			// Which courses share a row, from top to bottom, chosen so that few lines cross
			// and none runs behind another course. A course that
			// isn't here goes in the free row nearest to the ones it builds on.
			rows: [
				["PH 211", "PH 212", "PH 213", "ECE 201", "ECE 202"],
				["ENGR 102", "ENGR 103", "CS 162", "CS 274"],
				["CS 261", "ECE 372"],
				["MTH 231", "CS 325"],
				["ECE 204"],
				["MTH 341", "MTH 342"],
				["MTH 256"],
				["MTH 254", "MTH 434"],
				["MTH 255"],
				["MTH 310", "MTH 311"],
			],
		},
		// Each term: a title and a list of courses, oldest term first. The page marks the
		// current and upcoming terms by itself from titles like "Winter 2027".
		// A course is [code, name] or [code, name, link to notes, ...more links].
		terms: [
			{
				title: "Fall 2025 🍂",
				courses: [
					["COMM 111Z", "Public Speaking"],
					["ENGR 102", "Design Engineering and Problem Solving"],
					["ENGR 115", "The OSU Engineering Student"],
					["MTH 231", "Elements of Discrete Mathematics"],
					["MTH 254", "Vector Calculus I"],
				],
			},
			{
				title: "Winter 2026 ❄️",
				courses: [
					["ENGR 103", "Engineering Computation and Algorithmic Thinking"],
					["MTH 255", "Vector Calculus II"],
					["MTH 310", "Foundations of Mathematics"],
					["MTH 341", "Linear Algebra I"],
					["PH 211", "General Physics with Calculus I"],
				],
			},
			{
				title: "Spring 2026 🍃",
				courses: [
					["CS 162", "Introduction to Computer Science II"],
					["ECE 204", "Digital Logic Design"],
					["FST 265", "Halal Food"],
					["MTH 256", "Applied Differential Equations"],
					["PH 212", "General Physics with Calculus II"],
				],
			},
			{
				title: "Summer 2026 ☀️",
				courses: [
					["CS 261", "Data Structures"],
					["PH 213", "General Physics with Calculus III"],
					["WR 227Z", "Technical Writing"],
				],
			},
			{
				title: "Fall 2026 🍂",
				courses: [
					["CS 325", "Analysis of Algorithms"],
					["ECE 201", "DC and Transient Circuits"],
					["ECE 372", "Introduction to Computer Networks"],
					["MTH 342", "Linear Algebra II"],
				],
			},
			{
				title: "Winter 2027 ❄️",
				courses: [
					["ECE 200", "Discrete-Time Signal Processing"],
					["ECE 202", "AC and Frequency-Dependent Circuits"],
					["MTH 311", "Advanced Calculus I"],
					["MTH 434", "Introduction to Differential Geometry"],
					["CS 274", "Introduction to Systems Programming"],
				],
			},
		],
	},

	// The Resume page. This is the same text as public/resume.pdf, so when you replace the PDF,
	// update it here too. An entry can have: title, org, place, dates, note, a list of points,
	// and a demo: a link to something on this site. Skills go under the first section, as in the PDF.
	resume: {
		sections: [
			{
				title: "Education",
				entries: [
					{
						title: "Oregon State University",
						place: "Corvallis, Oregon",
						dates: "Expected June 2029",
						note: "B.S. in Electrical and Computer Engineering and Mathematics, minor in Computer Science. GPA: 4.0",
						demo: { to: "/coursework", text: "See my courses" },
						points: ["National Society of Black Engineers, Muslim Student Association, AI Club"],
					},
				],
			},
			{
				title: "Experience",
				entries: [
					{
						title: "Community and Program Assistant",
						org: "Ettihad Cultural Center",
						place: "Corvallis, Oregon",
						dates: "Oct. 2026 – Present",
						points: [
							"Staff the Cultural Resource Center front desk, handling phone, email, and in-person inquiries and giving tours to students and campus partners",
							"Plan and run cultural events for 100+ attendees, covering logistics, promotion, check-in, and room setup",
							"Collaborate with student organizations and campus departments to build an inclusive community for students from underrepresented backgrounds",
							"Connect students to campus resources such as food and housing support, and refer crises to professional staff",
						],
					},
					{
						title: "Course Grader, Discrete Mathematics",
						org: "Oregon State University",
						place: "Remote",
						dates: "Oct. 2026 – Present",
						demo: { to: "/lab#mst", text: "Watch a minimum spanning tree grow in the Lab" },
						points: [
							"Grade weekly assignments for approximately 80 students, evaluating proofs for correctness, rigor, and clarity",
							"Assess work on logic and set theory, direct proof, contradiction and contraposition, induction and recursion, combinatorics, and graph theory, including minimum spanning trees",
						],
					},
					{
						title: "Robotics Programmer",
						org: "Crescent Valley High School Robotics",
						place: "Corvallis, Oregon",
						dates: "Sept. 2021 – June 2023",
						points: [
							"Programmed the robot's hopper and elevator mechanisms in C++ and Java to collect and score game pieces",
							"Partnered with the electrical, fabrication, and design sub-teams to test and refine our code on the robot, helping the team qualify for the World Championships",
							"Helped the team place 10th out of 39,175 and set a world record for the highest unpenalized score",
						],
					},
				],
			},
			{
				title: "Projects",
				entries: [
					{
						title: "8-Bit ALU",
						org: "SystemVerilog, FPGA",
						demo: { to: "/lab#alu", text: "Try a small version in the Lab" },
						points: [
							"Implemented the bitwise operator modules (AND, OR, XOR) and the operand output buffer in SystemVerilog, integrated into a larger 8-bit ALU supporting 9 total operations",
							"Collaborated with a team of 3–4 to design and deploy a full ALU pipeline, dividing work into independently testable modules to enable asynchronous, parallel development",
							"Contributed to a shared testbench effort that validated all 9 operations end-to-end, achieving a 10/10 pass rate including overflow edge cases",
							"Supported integration and debugging as modules (including custom multiplication and modulo operators) were combined into a single FSM-driven ALU and deployed to an FPGA (Intel MAX 10) with 7-segment display output",
						],
					},
					{
						title: "Semiconductor and Robotics Manufacturing Program",
						org: "Analog Devices, Intel",
						place: "Beaverton, OR",
						dates: "June 2026",
						points: [
							"Built and programmed an ESP32-based rover from scratch, integrating mechanical components, motor soldering, and electronic wiring into a functional autonomous system",
							"Developed C++ obstacle-avoidance logic using IR sensors, enabling the rover to navigate confined spaces",
							"Applied electrical fundamentals and industrial safety principles through hands-on and VR-based training modules covering semiconductor equipment maintenance and industrial leak detection",
							"Toured Intel's semiconductor fabrication facility and explored CPU validation, AI integration, and advanced manufacturing processes with process engineers",
						],
					},
				],
			},
		],
		skills: [
			["Languages", "Python, C/C++, Java, JavaScript, TypeScript, SystemVerilog, HTML/CSS"],
			["Frameworks & Libraries", "React, Next.js, Material-UI, NumPy, Matplotlib"],
			["Tools & Hardware", "Git, GitHub, VS Code, Intel MAX 10 FPGA, ESP32 microcontroller"],
		],
	},

	// Each project: a one-line description for the card, and optional "details"
	// paragraphs shown when the card is clicked.
	// Leave a link out (or set it to "") to hide its button.
	projects: [
		{
			image: kallikoreImage,
			title: "Kallikore",
			description: "A news app you talk to: tell it what you care about, and it finds today's stories from around the world and pins them on a 3D globe.",
			details: [
				"Kallikore replaces the endless news feed with a conversation. You chat with an assistant about your interests and the places you care about, and it turns that conversation into a profile of what you want to read.",
				"For each region you follow, it pulls the latest articles, ranks them against your interests using multilingual sentence embeddings, and has an LLM write a one-line reason for each pick and work out where the story happened. The results show up as pins on an interactive globe, and articles in other languages can be translated in place.",
				"Built in a team at BeaverHacks 2026.",
			],
			tags: ["Next.js", "React", "TypeScript", "MapLibre GL", "Python", "sentence-transformers", "NVIDIA NIM (Kimi K2)", "World News API", "Google Cloud Translation"],
			github: "https://github.com/farisari/kallikore",
		},
	],


	// Each book: title, and optionally author, a short note, a link, a demo on this site, and the code of a course on the same subject.
	reading: {
		intro: "Books, articles, and papers I'm reading, have read, and want to read.",
		// A section with no entries shows as an empty panel.
		sections: [
			{
				title: "Currently Reading 📖",
				books: [
					{ title: "Linear Algebra Done Wrong", author: "Sergei Treil", link: "https://sites.google.com/a/brown.edu/sergei-treil-homepage/linear-algebra-done-wrong", note: "Book, free online", demo: { to: "/lab#matrix", text: "See what a matrix does" }, course: "MTH 342" },
				],
			},
			{
				title: "Finished ✅",
				books: [
					{ title: "What Is Good Mathematics?", author: "Terence Tao", link: "https://arxiv.org/abs/math/0702396", note: "Article, free online" },
					{ title: "Augmenting Long-term Memory", author: "Michael Nielsen", link: "https://augmentingcognition.com/ltm.html", note: "Essay, free online" },
				],
			},
			{
				title: "Plan to Read 📚",
				books: [
					{ title: "Understanding Analysis", author: "Stephen Abbott", link: "https://link.springer.com/book/10.1007/978-1-4939-2712-8", course: "MTH 311" },
					{ title: "Differential Geometry of Curves and Surfaces", author: "Kristopher Tapp", link: "https://link.springer.com/book/10.1007/978-3-319-39799-3", demo: { to: "/geometry", text: "See how surfaces curve" }, course: "MTH 434" },
				],
			},
		],
	},

	sketches: {
		title: "Sketches",
		intro: "Below is a collection of a selected few of my sketches.",
		images: [sketch1, sketch2, sketch3, sketch4],
	},
};

export default content;
