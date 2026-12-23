import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Outlet, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import Chess from './Chess';
import Home from './Home';
import Imposter from './Imposter';
import Page from './Page';
import Project from './Project';
import SideMenu from './SideMenu';
import Sketch from './Sketch';
import content from './content';
import pages from './pages.json';
import { termStatus } from './terms';

const External = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

const About = () => (
	<Page title={content.about.greeting}>
		<Grid container spacing={{ xs: 3, md: 5 }} alignItems="flex-start">
			<Grid item xs={12} sm={6} md={7}>
				<Stack spacing={2}>
					{content.about.paragraphs.map((text, idx) => (
						<Typography key={idx} sx={{ fontSize: '1.15rem' }}>
							{Array.isArray(text)
								? text.map((part, i) => typeof part === 'string' ? part : <Link key={i} to={part.to}><b>{part.text}</b></Link>)
								: text}
						</Typography>
					))}
				</Stack>
			</Grid>
			<Grid item xs={12} sm={6} md={5}>
				<Card sx={{ lineHeight: 0 }}>
					<img src={content.about.image} alt={content.about.imageAlt} width="754" height="1000" style={{ width: '100%', height: 'auto' }} />
				</Card>
			</Grid>
		</Grid>
	</Page>
);

const STATUS_LABEL = { current: 'This term', upcoming: 'Upcoming' };

const Coursework = () => (
	<Page title="Coursework" intro={content.coursework.school}>
		<Grid container spacing={2}>
			{/* Newest term first */}
			{content.coursework.terms.slice().reverse().map((term) => {
				const label = STATUS_LABEL[termStatus(term.title)];
				return (
					<Grid item xs={12} sm={6} key={term.title}>
						<Paper sx={{ p: 2.5, height: '100%' }}>
							<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
								<Typography variant="h2">{term.title}</Typography>
								{label ? <Chip label={label} size="small" color="primary" variant={label === 'Upcoming' ? 'outlined' : 'filled'} /> : null}
							</Box>
							<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
								{term.courses.map(([code, name, ...notes]) => (
									<Box component="li" key={code} sx={{ display: 'grid', gridTemplateColumns: '6rem minmax(0, 1fr)', columnGap: 1, py: 0.4, lineHeight: 1.4 }}>
										<b>{code}</b>
										<span>
											{name.replace(/ (I+)$/, '\u00a0$1')}
											{notes.map((href, i) => <span key={href}> <External href={href}>notes{notes.length > 1 ? ` ${i + 1}` : ''}</External></span>)}
										</span>
									</Box>
								))}
							</Box>
						</Paper>
					</Grid>
				);
			})}
		</Grid>
	</Page>
);

const Projects = () => (
	<Page title="Projects">
		<Grid container spacing={2}>
			{content.projects.map((project) => (
				<Grid item xs={12} sm={6} md={4} key={project.title}>
					<Project alt={project.title} {...project} />
				</Grid>
			))}
		</Grid>
	</Page>
);

const Resume = () => {
	const pdf = `${process.env.PUBLIC_URL}/resume.pdf`;
	return (
		<Page title="Resume">
			<Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
				<Button variant="contained" disableElevation component="a" href={pdf} target="_blank" rel="noreferrer">Open PDF</Button>
				<Button variant="outlined" component="a" href={pdf} download="Faris-Ari-Resume.pdf">Download</Button>
			</Stack>
			{/* Phone browsers can't show a PDF inside a page, so they get a picture of it that opens the PDF. */}
			<Card sx={{ display: { xs: 'block', md: 'none' }, lineHeight: 0 }}>
				<External href={pdf}>
					<img src={`${process.env.PUBLIC_URL}/resume-preview.jpg`} alt="Resume preview. Opens the PDF." loading="lazy" style={{ width: '100%' }} />
				</External>
			</Card>
			<Card sx={{ display: { xs: 'none', md: 'block' }, lineHeight: 0 }}>
				<iframe src={`${pdf}#view=FitH`} title="Resume" style={{ width: '100%', height: '85vh', border: 0 }} />
			</Card>
		</Page>
	);
};

const Geometry = () => {
	const { title, intro, app, github, image, imageAlt } = content.geometry;
	const url = `${process.env.PUBLIC_URL}${app}`;
	// On phones the 3D model would trap scrolling inside the page, so they get a picture that opens the app.
	const embed = useMediaQuery((theme) => theme.breakpoints.up('md'), { noSsr: true });
	return (
		<Page title={title} intro={intro} wide>
			<Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
				<Button variant="contained" disableElevation component="a" href={url} target="_blank" rel="noreferrer">Open full screen</Button>
				<Button variant="outlined" component="a" href={github} target="_blank" rel="noreferrer">View code</Button>
			</Stack>
			<Card sx={{ lineHeight: 0 }}>
				{embed
					? <iframe src={url} title={title} style={{ width: '100%', height: 'calc(100vh - 270px)', minHeight: 560, border: 0 }} />
					: <External href={url}><img src={image} alt={`${imageAlt}. Opens the app.`} width="908" height="681" style={{ width: '100%', height: 'auto' }} /></External>}
			</Card>
		</Page>
	);
};

const ReadingList = () => (
	<Page title="Reading" intro={content.reading.intro}>
		<Stack spacing={2}>
			{content.reading.sections.map((section) => (
				<Paper key={section.title} sx={{ p: 2.5 }}>
					<Typography variant="h2" sx={{ mb: 1 }}>{section.title}</Typography>
					{section.books.length === 0 ? <Typography color="text.secondary">Nothing here right now.</Typography> : null}
					<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
						{section.books.map((book) => (
							<Box component="li" key={book.title} sx={{ py: 0.75 }}>
								<b>{book.link ? <External href={book.link}>{book.title}</External> : book.title}</b>
								{book.author ? <Box component="span" sx={{ color: 'text.secondary' }}> by {book.author}</Box> : null}
								{book.note ? <Box sx={{ color: 'text.secondary' }}>{book.note}</Box> : null}
							</Box>
						))}
					</Box>
				</Paper>
			))}
		</Stack>
	</Page>
);

const Sketches = () => (
	<Page title={content.sketches.title} intro={content.sketches.intro}>
		<Grid container spacing={2}>
			{content.sketches.images.map((img, idx) => (
				<Grid item xs={12} sm={6} md={4} lg={3} key={idx}>
					<Sketch image={img} alt={`Sketch ${idx + 1}`} />
				</Grid>
			))}
		</Grid>
	</Page>
);

const NotFound = () => (
	<Page title="Page not found" intro="There's nothing at this address. It may have moved, or the link may have a typo.">
		<Button variant="contained" disableElevation component={Link} to="/">Go to the home page</Button>
	</Page>
);

// On every page change: sets the tab title, scrolls to the top and counts a view in GoatCounter.
const PageChange = () => {
	const { pathname } = useLocation();
	React.useEffect(() => {
		const page = pages.find((p) => !p.hidden && p.path === (pathname.replace(/\/+$/, '') || '/'));
		const title = page ? page.title : 'Page not found';
		document.title = title ? `${title} · ${content.name}` : content.name;
		window.scrollTo(0, 0);

		let tries = 0;
		let timer;
		const send = () => {
			if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: pathname });
			else if (tries++ < 20) timer = setTimeout(send, 250);
		};
		send();
		return () => clearTimeout(timer);
	}, [pathname]);
	return null;
};

const Layout = () => (
	<Box sx={{ display: { md: 'flex' } }}>
		<SideMenu />
		<Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}><Outlet /></Box>
	</Box>
);

const elements = {
	'/about': <About />,
	'/coursework': <Coursework />,
	'/projects': <Projects />,
	'/reading': <ReadingList />,
	'/chess': <Chess />,
	'/geometry': <Geometry />,
	'/imposter': <Imposter />,
	'/resume': <Resume />,
	'/sketches': <Sketches />,
};

const App = () => (
	<Router basename="/">
		<PageChange />
		<Routes>
			<Route path="/" element={<Home />} />
			<Route element={<Layout />}>
				{pages.filter((p) => !p.hidden && elements[p.path]).map((p) => (
					<Route key={p.path} path={p.path} element={elements[p.path]} />
				))}
				<Route path="*" element={<NotFound />} />
			</Route>
		</Routes>
	</Router>
);

export default App;
