import { ImageResponse } from 'next/og';
import { BrandGlyph } from '@/components/shared/BrandGlyph';

export const size = {
	width: 180,
	height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
	return new ImageResponse(
		<div
			style={{
				width: '100%',
				height: '100%',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				backgroundColor: '#a61b35',
			}}
		>
			<BrandGlyph style={{ width: 118, height: 118, color: '#ffffff' }} />
		</div>,
		size,
	);
}
