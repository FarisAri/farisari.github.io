import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import MenuIcon from '@mui/icons-material/Menu';
import HomeIcon from '@mui/icons-material/Home';
import PersonIcon from '@mui/icons-material/Person';
import SchoolIcon from '@mui/icons-material/School';
import WorkIcon from '@mui/icons-material/Work';
import BrushIcon from '@mui/icons-material/Brush';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import DescriptionIcon from '@mui/icons-material/Description';
import SvgIcon from '@mui/material/SvgIcon';

import content from './content';
import pages from './pages.json';

const PawnIcon = () => (
	<SvgIcon><path d="M12 3a4 4 0 0 0-2.6 7.04H8v2h2.2c-.1 2.7-.9 4.6-2.7 5.96h9c-1.8-1.36-2.6-3.26-2.7-5.96H16v-2h-1.4A4 4 0 0 0 12 3zM6 19h12v2H6z" /></SvgIcon>
);

const icons = {
	'/': <HomeIcon />,
	'/about': <PersonIcon />,
	'/coursework': <SchoolIcon />,
	'/projects': <WorkIcon />,
	'/reading': <MenuBookIcon />,
	'/chess': <PawnIcon />,
	'/resume': <DescriptionIcon />,
	'/sketches': <BrushIcon />,
};

const drawerWidth = 190;

export default function SideMenu() {
	const { pathname } = useLocation();
	const [mobileOpen, setMobileOpen] = useState(false);
	const here = pathname.replace(/\/+$/, '') || '/';

	const menu = (
		<>
			<Avatar alt="" src={content.avatar} sx={{ width: 96, height: 96, mx: 'auto', mt: 3, mb: 1 }} />
			<Box sx={{ textAlign: 'center', fontWeight: 700, fontSize: '1.1rem', mb: 2 }}>{content.name}</Box>
			<Divider />
			<List component="nav" aria-label="Pages" sx={{ px: 1 }}>
				{pages.filter((p) => !p.hidden).map((p) => (
					<ListItemButton
						key={p.path}
						component={Link}
						to={p.path}
						selected={p.path === here}
						aria-current={p.path === here ? 'page' : undefined}
						onClick={() => setMobileOpen(false)}
						sx={{
							borderRadius: 1, color: 'text.primary', mb: 0.25,
							'&.Mui-selected': { color: 'primary.main', '& .MuiListItemIcon-root': { color: 'primary.main' }, '& .MuiListItemText-primary': { fontWeight: 600 } },
						}}
					>
						<ListItemIcon sx={{ minWidth: 38 }}>{icons[p.path]}</ListItemIcon>
						<ListItemText primary={p.name} />
					</ListItemButton>
				))}
			</List>
		</>
	);

	return (
		<>
			{/* Top bar on phones */}
			<Box component="header" sx={{
				display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 0.5, px: 1, py: 0.5,
				position: 'sticky', top: 0, zIndex: 'appBar', bgcolor: 'background.default', borderBottom: 1, borderColor: 'divider',
			}}>
				<IconButton onClick={() => setMobileOpen(true)} aria-label="Open menu"><MenuIcon /></IconButton>
				<Box component={Link} to="/" sx={{ fontWeight: 700, fontSize: '1.1rem' }}>{content.name}</Box>
			</Box>
			<Drawer
				variant="temporary"
				open={mobileOpen}
				onClose={() => setMobileOpen(false)}
				sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: 230 } }}
			>
				{menu}
			</Drawer>

			{/* Always visible on wider screens */}
			<Drawer
				variant="permanent"
				sx={{
					display: { xs: 'none', md: 'block' }, width: drawerWidth, flexShrink: 0,
					'& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' },
				}}
			>
				{menu}
			</Drawer>
		</>
	);
}
