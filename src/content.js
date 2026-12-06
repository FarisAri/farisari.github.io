// All the text, links and images on the site live in this file.
// Replace the placeholders below with your own information.

import avatar from './static/avatar.svg';
import aboutImage from './static/about.svg';
import projectImage from './static/project.svg';
import sketch1 from './static/sketch1.svg';
import sketch2 from './static/sketch2.svg';
import sketch3 from './static/sketch3.svg';
import sketch4 from './static/sketch4.svg';

const content = {
	// Shown on the home page, the side menu and the browser tab.
	name: "Your Name",
	location: "City, Country",
	email: "you@example.com",
	avatar: avatar,

	// Icons on the home page. Remove a line to hide that icon.
	links: {
		github: "https://github.com/your-username",
		linkedin: "https://www.linkedin.com/in/your-username",
		youtube: "https://youtube.com/@your-channel",
	},

	about: {
		greeting: "Hi there! 👋",
		paragraphs: [
			"I am Your Name. Write a sentence or two here about who you are and what you do.",
			"Write about your interests, hobbies, or what you are working on right now.",
			"Add anything else you would like visitors to know, with links if you like.",
		],
		image: aboutImage,
	},

	coursework: {
		school: "@ Your University",
		// Each term: a title and a list of courses.
		// A course is [code, name] or [code, name, link to notes, ...more links].
		terms: [
			{
				title: "Fall 20XX 🍂",
				courses: [
					["COURSE 101", "Course Name"],
					["COURSE 102", "Course Name", "#"],
					["COURSE 103", "Course Name"],
				],
			},
			{
				title: "Spring 20XX 🍃",
				courses: [
					["COURSE 201", "Course Name"],
					["COURSE 202", "Course Name"],
					["COURSE 203", "Course Name", "#", "#"],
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

	sketches: {
		title: "Sketches",
		intro: "Below is a collection of a selected few of my sketches.",
		images: [sketch1, sketch2, sketch3, sketch4],
	},
};

export default content;
