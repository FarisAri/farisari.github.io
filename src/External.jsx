// A link to another site, or to a file, that opens in a new tab.
export default function External({ children, ...props }) {
	return <a target="_blank" rel="noreferrer" {...props}>{children}</a>;
}
