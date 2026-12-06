// All the text, links and images on the site live in this file.
// Replace the placeholders below with your own information.

import avatar from './static/avatar.jpg';
import aboutImage from './static/about.jpg';
import projectImage from './static/project.svg';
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

	about: {
		greeting: "Hi there! 👋",
		paragraphs: [
			"I am Faris Ari, a student at Oregon State University pursuing a double degree in Electrical and Computer Engineering and Mathematics, with a minor in Computer Science.",
			"In my free time, I enjoy chess, speedcubing, and basketball.",
			"I am interested in pure math and in the intersections of ECE, math, and CS, such as algorithms, AI/ML, computer networking, and other related fields.",
		],
		image: aboutImage,
	},

	coursework: {
		school: "@ Oregon State University",
		// Each term: a title and a list of courses.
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

	// Leave a link out (or set it to "") to hide its button.
	projects: [
		{
			image: projectImage,
			title: "Project One",
			description: "A short description of the project: what it does, what you built it with, and any awards it won.",
			github: "#",
			demo: "#",
		},
		{
			image: projectImage,
			title: "Project Two",
			description: "A short description of the project: what it does, what you built it with, and any awards it won.",
			github: "#",
			report: "#",
		},
		{
			image: projectImage,
			title: "Project Three",
			description: "A short description of the project: what it does, what you built it with, and any awards it won.",
			github: "#",
			devpost: "#",
			tryitout: "#",
		},
	],

	// Each book: title, and optionally author, a short note, and a link.
	reading: {
		intro: "Books I'm reading, have read, and want to read.",
		sections: [
			{
				title: "Currently Reading 📖",
				books: [
					{ title: "Linear Algebra Done Wrong", author: "Sergei Treil", link: "https://sites.google.com/a/brown.edu/sergei-treil-homepage/linear-algebra-done-wrong?authuser=0" },
				],
			},
			{
				title: "Finished ✅",
				books: [
					{ title: "Book Title", author: "Author Name", note: "A sentence about what you thought of it." },
					{ title: "Book Title Two", author: "Author Name" },
				],
			},
			{
				title: "Want to Read 📚",
				books: [
					{ title: "What Is Good Mathematics?", author: "Terence Tao", link: "https://arxiv.org/abs/math/0702396" },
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
