import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useNavigate, useLocation, Link } from 'react-router-dom';

import './App.css';
import React from 'react'
import Button from '@mui/material/Button';
import SideMenu from './SideMenu'
import Project from './Project'
import Sketch from './Sketch'
import Chess from './Chess'
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import EmailIcon from '@mui/icons-material/Email';
import GitHubIcon from '@mui/icons-material/GitHub';
import YouTubeIcon from '@mui/icons-material/YouTube';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import Typography from '@mui/material/Typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';

import content from './content';

const allPages = [
  { name: "About", path: "/about" },
  { name: "Coursework", path: "/coursework" },
  // { name: "Projects", path: "/projects" },  // hidden for now
  { name: "Reading", path: "/reading" },
  { name: "Resume", path: "/resume" },
  // { name: content.sketches.title, path: "/sketches" }  // hidden for now
];

const avatarSize = { xs: "min(150px, 25dvh)", sm: "min(250px, 35dvh)", md: "min(384px, 42dvh)" };

const headingStyle = { fontSize: "clamp(0.8rem, 3vw, 1rem)", fontWeight: "bold", margin: 0 };

const Home = () => {
	const navigate = useNavigate();
	const { links } = content;
	return (
		<div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100dvh", overflow: "hidden", boxSizing: "border-box", padding: "1rem 0" }}>
			<Avatar
				alt={content.name}
				src={content.avatar}
				sx={{ width: avatarSize, height: avatarSize, mb: 2 }}
			/>

			<h1 style={{ fontSize: "clamp(1.5rem, 6vw, 3rem)", fontWeight: "bold", margin: 0, marginBottom: "0.5rem" }}>
				{content.name}
			</h1>

			<Stack direction={{ xs: "column", sm: "row" }} spacing={0.5} justifyContent="center" alignItems="center" sx={{ marginBottom: 2 }}>
				<h6 style={headingStyle}>{content.location}</h6>
				<h6 style={headingStyle}>&nbsp;·&nbsp;</h6>
				<h6 style={headingStyle}>{content.email}</h6>
			</Stack>

			<Stack spacing={2} direction={{ xs: "column", sm: "row" }} alignItems="center" justifyContent="center" sx={{ marginBottom: 2 }}>
				{allPages.map((item) => (
				<Button
					key={item.name}
					variant="text"
					sx={{ color: (theme) => `${theme.palette.primary.main} !important` }}
					onClick={() => navigate(item.path)}
				>
					{item.name}
				</Button>
				))}
			</Stack>

			<Stack spacing={2} direction="row">
				{links.youtube ? <a href={links.youtube} target="_blank" rel="noreferrer"><YouTubeIcon/></a> : null}
				{content.email ? <a href={`mailto:${content.email}`} aria-label="Email"><EmailIcon/></a> : null}
				{links.github ? <a href={links.github} target="_blank" rel="noreferrer"><GitHubIcon/></a> : null}
				{links.linkedin ? <a href={links.linkedin} target="_blank" rel="noreferrer"><LinkedInIcon/></a> : null}
			</Stack>

		</div>
	);
};

const About = () => (
  <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>
    <SideMenu />

    <Box sx={{ flexGrow: 1, bgcolor: 'background.default', p: { xs: 2, md: 5 }, maxWidth: 960, mx: 'auto', width: '100%' }}>
	  <p style={{fontSize:"300%"}}>{content.about.greeting}</p>

      <Grid container spacing={2} alignItems="flex-start">
        {/* Text column */}
        <Grid item xs={12} md={6}>
          <Stack spacing={2}>
            {content.about.paragraphs.map((text, idx) => (
              <Typography key={idx} sx={{ fontSize: "clamp(1rem, 3vw, 1.2rem)" }}>
                {Array.isArray(text)
                  ? text.map((part, i) => typeof part === "string" ? part : <Link key={i} to={part.to}><b>{part.text}</b></Link>)
                  : text}
              </Typography>
            ))}
          </Stack>
        </Grid>

        {/* Image column */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardMedia
              component="img"
              image={content.about.image}
              alt="about"
              sx={{
                width: "100%",
                height: "auto",
                borderRadius: 1,
              }}
            />
          </Card>
        </Grid>
      </Grid>
    </Box>
  </Box>
);

const Coursework = () => (
	<Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>

		<SideMenu/>

		<Box sx={{ flexGrow: 1, bgcolor: 'background.default', p: { xs: 2, md: 5 }, maxWidth: 960, mx: 'auto', width: '100%' }}>
			<div>
				<p style={{fontSize:"300%"}}>Coursework</p>
				<p>{content.coursework.school}</p>
				{content.coursework.terms.map((term, termIdx) => (
					<React.Fragment key={term.title}>
						{termIdx > 0 ? <br></br> : null}
						<Accordion defaultExpanded>
							<AccordionSummary
							expandIcon={<ExpandMoreIcon />}
							aria-controls={`panel${termIdx}-content`}
							id={`panel${termIdx}-header`}
							>
							<Typography sx={{ pl: 2 }}>{term.title}</Typography>
							</AccordionSummary>
							<AccordionDetails>
								{term.courses.map((item) => (<Typography key={item[0]}>
									<b>{item[0]}</b>: {item[1]} {item.length > 2 ? (
									<span>
										[
										{Array.from({ length: item.length - 2 }).map((_, index) => (
										<span key={index}>
											<a href={item[index + 2]} target="_blank" rel="noreferrer">
											notes
											</a>
											{index !== item.length - 3 ? ", " : ""}
										</span>
										))}
										]
									</span>
									) : ""}
								</Typography>))}
							</AccordionDetails>
						</Accordion>
					</React.Fragment>
				))}
			</div>
		</Box>
	</Box>
);

const Projects = () => (
	<Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>

		<SideMenu/>

		<Box sx={{ flexGrow: 1, bgcolor: 'background.default', p: { xs: 2, md: 5 }, maxWidth: 960, mx: 'auto', width: '100%' }}>
			<div>
				<p style={{fontSize:"300%"}}>Project Gallery</p>
				<br></br>

				<Grid container spacing={2}>
					{content.projects.map((project) => (
						<Grid item xs={12} sm={6} md={4} key={project.title}>
							<Project alt={project.title} {...project} />
						</Grid>
					))}
				</Grid>

			</div>
		</Box>
	</Box>
);

const Resume = () => {
	const pdf = process.env.PUBLIC_URL + "/resume.pdf";
	return (
		<Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>

			<SideMenu/>

			<Box sx={{ flexGrow: 1, bgcolor: 'background.default', p: { xs: 2, md: 5 }, maxWidth: 960, mx: 'auto', width: '100%' }}>
				<p style={{fontSize:"300%"}}>Resume</p>
				<p><a href={pdf} target="_blank" rel="noreferrer">Open the PDF in a new tab</a></p>
				<Box component="iframe" src={pdf} title="Resume"
					sx={{ width: "100%", height: "85vh", border: "1px solid #ddd", borderRadius: 1 }} />
			</Box>
		</Box>
	);
};

const ReadingList = () => (
	<Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>

		<SideMenu/>

		<Box sx={{ flexGrow: 1, bgcolor: 'background.default', p: { xs: 2, md: 5 }, maxWidth: 960, mx: 'auto', width: '100%' }}>
			<div>
				<p style={{fontSize:"300%"}}>Reading</p>
				<p style={{fontSize:"120%"}}>{content.reading.intro}</p>
				{content.reading.sections.map((section, sectionIdx) => (
					<React.Fragment key={section.title}>
						{sectionIdx > 0 ? <br></br> : null}
						<Accordion defaultExpanded>
							<AccordionSummary expandIcon={<ExpandMoreIcon />}>
								<Typography sx={{ pl: 2 }}>{section.title}</Typography>
							</AccordionSummary>
							<AccordionDetails>
								{section.books.map((book) => (
									<Typography key={book.title} sx={{ mb: 1 }}>
										{book.link
											? <a href={book.link} target="_blank" rel="noreferrer"><b>{book.title}</b></a>
											: <b>{book.title}</b>}
										{book.author ? <span> by {book.author}</span> : null}
										{book.note ? <span style={{ color: "#6b6b6b" }}> — {book.note}</span> : null}
									</Typography>
								))}
							</AccordionDetails>
						</Accordion>
					</React.Fragment>
				))}
			</div>
		</Box>
	</Box>
);

const Sketches = () => (
	<Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>

		<SideMenu/>

		<Box sx={{ flexGrow: 1, bgcolor: 'background.default', p: { xs: 2, md: 5 }, maxWidth: 960, mx: 'auto', width: '100%' }}>
		<div>
			<p style={{fontSize:"300%"}}>{content.sketches.title}</p>
			<p style={{fontSize:"120%"}}>{content.sketches.intro}</p>

			<Grid container spacing={2}>
				{content.sketches.images.map((img, idx) => (
					<Grid item xs={12} sm={6} md={4} lg={3} key={idx}>
					<Sketch image={img} alt={`Sketch ${idx + 1}`} />
					</Grid>
				))}
			</Grid>
		</div>
		</Box>
	</Box>
);

// Counts a page view in GoatCounter each time the page changes.
const PageTracker = () => {
  const { pathname } = useLocation();
  React.useEffect(() => {
    let tries = 0;
    const send = () => {
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: pathname });
      else if (tries++ < 20) setTimeout(send, 250);
    };
    send();
  }, [pathname]);
  return null;
};

const App = () => {
  React.useEffect(() => { document.title = content.name; }, []);
  return (
    <Router basename="/">
      <PageTracker/>
      <Routes>
        <Route path="/" element={<Home/>} />
        <Route path="/about" element={<About/>} />
        <Route path="/coursework" element={<Coursework/>} />
        {/* <Route path="/projects" element={<Projects/>} /> hidden for now */}
        <Route path="/reading" element={<ReadingList/>} />
        <Route path="/resume" element={<Resume/>} />
        <Route path="/chess" element={<Chess/>} />
        {/* <Route path="/sketches" element={<Sketches/>} /> hidden for now */}
      </Routes>
    </Router>
  );
};

export default App;
