import React, { useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import { CardActionArea } from '@mui/material';
import CardActions from '@mui/material/CardActions';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';

const LINKS = [
    ['github', 'github'],
    ['devpost', 'devpost'],
    ['report', 'report'],
    ['poster', 'poster'],
    ['demo', 'demo'],
    ['tryitout', 'try it out!'],
];

function LinkButtons(props) {
    return LINKS.map(([key, label]) => props[key]
        ? <Button key={key} size="small"><a href={props[key]} target="_blank" rel="noreferrer" className="button">{label}</a></Button>
        : null);
}

export default function Project(props) {
    const { image, alt, title, description, details, tags } = props;
    const [open, setOpen] = useState(false);
    const hasDetails = details && details.length > 0;

    return (
        <>
            <Card sx={{ maxWidth: 345, margin: "auto" }}>
                <CardActionArea
                    onClick={hasDetails ? () => setOpen(true) : undefined}
                    sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                >
                    <CardMedia
                        component="img"
                        height="140"
                        image={image}
                        alt={alt}
                        sx={{ width: '100%' }}
                    />
                    <CardContent sx={{ px: 2 }}>
                        <Typography gutterBottom variant="h5" component="div">
                            {title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {description}
                        </Typography>
                        {hasDetails ? (
                            <Typography variant="body2" sx={{ mt: 1, color: 'primary.main' }}>
                                Read more →
                            </Typography>
                        ) : null}
                    </CardContent>
                </CardActionArea>
                <CardActions>
                    <LinkButtons {...props} />
                </CardActions>
            </Card>

            {hasDetails ? (
                <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth scroll="body">
                    <DialogTitle sx={{ pr: 6 }}>
                        {title}
                        <IconButton aria-label="close" onClick={() => setOpen(false)}
                            sx={{ position: 'absolute', right: 8, top: 8 }}>
                            <CloseIcon />
                        </IconButton>
                    </DialogTitle>
                    <DialogContent>
                        <img src={image} alt={alt} style={{ width: '100%', borderRadius: 8, marginBottom: 16 }} />
                        {details.map((text, idx) => (
                            <Typography key={idx} sx={{ mb: 1.5 }}>{text}</Typography>
                        ))}
                        {tags && tags.length > 0 ? (
                            <Typography variant="body2" color="text.secondary">
                                <b>Built with:</b> {tags.join(', ')}
                            </Typography>
                        ) : null}
                    </DialogContent>
                    <DialogActions>
                        <LinkButtons {...props} />
                    </DialogActions>
                </Dialog>
            ) : null}
        </>
    );
}
