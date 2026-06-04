import React from 'react';
import { motion } from 'framer-motion';
import './Layout.scss';

interface LayoutProps {
	left: React.ReactNode;
	right: React.ReactNode;
}

function Layout({ left, right }: LayoutProps) {
	return (
		<div className="border">
			<div className="container">
				{/* Left Side remains the same */}
				<main className="page left">{left}</main>

				<div className="spine"></div>

				{/* Right Side: Shadow stays still, content flips */}
				<div className="page right" style={{ position: 'relative', perspective: '2000px', background: 'transparent' }}>
					{/* This background div stays still to hold the "5 pages" look */}
					<div className="page-background" style={{ position: 'absolute', inset: 0, zIndex: -1 }}></div>

					<motion.aside
						className="page-content"
						initial={{ opacity: 1 }} 
						animate={{ opacity: 1 }}
						exit={{ 
							// rotateY: -180,
							opacity: 0 ,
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
							backgroundColor: "#fff", // The actual page color
							borderRadius: "0 8px 8px 0",
							backfaceVisibility: "hidden",
							transformStyle: "preserve-3d"
						}}
					>
						{right}
					</motion.aside>
				</div>
			</div>
		</div>
	);



}

export default Layout;
