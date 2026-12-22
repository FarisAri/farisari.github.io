import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// The heading, intro line and spacing shared by every page except Home. "wide" gives a page more room.
export default function Page({ title, intro, wide, children }) {
	return (
		<Box sx={{ maxWidth: wide ? 1400 : 960, mx: 'auto', px: { xs: 2, sm: 4, md: 5 }, pt: { xs: 3, md: 6 }, pb: { xs: 5, md: 8 } }}>
			<Typography variant="h1">{title}</Typography>
			{intro ? (
				<Typography sx={{ mt: 1, fontSize: '1.15rem', color: 'text.secondary', maxWidth: '65ch' }}>{intro}</Typography>
			) : null}
			<Box sx={{ mt: { xs: 3, md: 4 } }}>{children}</Box>
		</Box>
	);
}
