import React from 'react';
import { Link } from 'react-router-dom';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import EmailIcon from '@mui/icons-material/Email';
import GitHubIcon from '@mui/icons-material/GitHub';
import YouTubeIcon from '@mui/icons-material/YouTube';

import content from './content';
import pages from './pages.json';
import { activeTerm, termStatus } from './terms';

// The line under each page name. Coursework and Reading fill themselves in from content.js.
function pageNote(path) {
	if (path === '/coursework') {
		const term = activeTerm(content.coursework.terms);
		if (term) {
			const name = term.title.split(' ').slice(0, 2).join(' '); // without the emoji
			return `${termStatus(term.title) === 'current' ? 'Now' : 'Next'}: ${name}`;
		}
	}
	if (path === '/reading') {
		const [current] = content.reading.sections[0].books;
		if (current) return `Now: ${current.title}`;
	}
	return content.home.notes[path];
}

const icons = [
	[content.email && `mailto:${content.email}`, 'Email', EmailIcon],
	[content.links.github, 'GitHub', GitHubIcon],
	[content.links.linkedin, 'LinkedIn', LinkedInIcon],
	[content.links.youtube, 'YouTube', YouTubeIcon],
].filter(([href]) => href);

const short = '@media (max-height: 700px)';
const photo = { xs: 'clamp(84px, 19dvh, 168px)', md: 'min(320px, 48dvh)' };

export default function Home() {
	return (
		<Box
			component="main"
			className="full-height"
			sx={{
				boxSizing: 'border-box', maxWidth: 940, mx: 'auto', px: 3, py: 2,
				display: 'flex', flexDirection: { xs: 'column', md: 'row' },
				alignItems: 'center', justifyContent: 'center', gap: { xs: 2, md: 8 },
			}}
		>
			<Avatar alt={content.name} src={content.avatar} sx={{ width: photo, height: photo }} />

			<Box sx={{ width: '100%', maxWidth: 460 }}>
				<Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
					<Typography variant="h1" sx={{ fontSize: { xs: '2.25rem', md: '3.25rem' } }}>{content.name}</Typography>
					<Typography sx={{ mt: 0.5, fontSize: { xs: '1rem', md: '1.2rem' }, lineHeight: 1.45 }}>{content.home.tagline}</Typography>
					<Typography sx={{ mt: 0.5, color: 'text.secondary', [short]: { display: 'none' } }}>{content.location}</Typography>
				</Box>

				<Box component="nav" aria-label="Pages" sx={{ mt: { xs: 1.5, md: 3 }, borderTop: 1, borderColor: 'divider' }}>
					{pages.filter((p) => !p.hidden && p.path !== '/').map((p) => (
						<Box
							key={p.path}
							component={Link}
							to={p.path}
							sx={{
								display: 'grid', gridTemplateColumns: '6.5rem minmax(0, 1fr)', alignItems: 'baseline', columnGap: 1,
								px: 1, py: 1.25, borderBottom: 1, borderColor: 'divider',
								[short]: { py: 0.75 },
								'&&:hover': { textDecoration: 'none', bgcolor: 'background.paper' },
							}}
						>
							<Box component="span" sx={{ fontWeight: 600, fontSize: '1.05rem' }}>{p.name}</Box>
							<Box component="span" sx={{ color: 'text.secondary', fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
								{pageNote(p.path)}
							</Box>
						</Box>
					))}
				</Box>

				<Box sx={{ mt: { xs: 1, md: 2 }, display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: { xs: 'center', md: 'flex-start' } }}>
					{icons.map(([href, label, Icon]) => (
						<IconButton key={label} component="a" href={href} aria-label={label} title={label} color="primary"
							{...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })}>
							<Icon />
						</IconButton>
					))}
					{content.email ? <Box component="a" href={`mailto:${content.email}`} sx={{ ml: 1 }}>{content.email}</Box> : null}
				</Box>
			</Box>
		</Box>
	);
}
