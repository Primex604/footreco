import './Layout.scss';
import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Outlet } from 'react-router-dom';
import { useLayoutVisibility } from './contexts/layoutContext';
import Shortcuts from './components/shortcuts/shortcuts';
import Breadcrumb from './components/breadcrumb/breadcrumb';

export interface LayoutContextType {
	setSides: (sides: LayoutProps) => void;
}

interface LayoutProps {
	left: ReactNode;
	right: ReactNode;
}

const renderContent = (content: any) => {
	if (!content || (Array.isArray(content) && content.length === 0)) {
		return null;
	}

	return (
		<motion.aside
			className="page-content"
			initial={{ opacity: 1 }}
			animate={{ opacity: 1 }}
			exit={{
				// rotateY: -180,
				opacity: 0,
				zIndex: 999,
				transformOrigin: "left center",
			}}
			transition={{ duration: 0.3, ease: "easeOut" }}
			style={{
				position: "absolute",
				top: 0,
				left: 0,
				width: "100%",
				height: "100%",
				backgroundColor: "#1e293b", // The actual page color
				borderRadius: "0 8px 8px 0",
				backfaceVisibility: "hidden",
				transformStyle: "preserve-3d",
				overflow: "auto"
			}}
		>
			{content}
		</motion.aside>
	)
}

function Layout() {
	const { sides, visibleSides } = useLayoutVisibility();

	return (
		<div className="border">
			<Shortcuts />
			<div className='content'>
				<Breadcrumb/>
				<div className="container"
					data-left-visible={visibleSides.left}
					data-right-visible={visibleSides.right}
				>
					<main className="page left">
						{sides.left}
					</main>

					<div className="spine"></div>

					<div className="page right">
						<div className="page-background" />
						{renderContent(sides.right)}
					</div>
				</div>
			</div>

			<Outlet />
		</div>
	);
}

export default Layout;

/*
<main className="page left">
					{sides.left}
				</main>

				<div className="spine"></div>

				Right Side: Shadow stays still, content flips 
				<div className="page right" style={{ position: 'relative', perspective: '2000px', background: 'transparent' }}>
					This background div stays still to hold the "5 pages" look 
					<div className="page-background" style={{ position: 'absolute', inset: 0, zIndex: -1 }}></div>

					{renderContent(sides.right)}
				</div>*/