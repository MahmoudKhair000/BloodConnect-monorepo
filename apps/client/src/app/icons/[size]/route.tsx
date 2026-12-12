import { ImageResponse } from 'next/og';
import { BrandGlyph } from '@/components/shared/BrandGlyph';

const iconSizes = new Set(['32', '192', '512']);

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ size: string }> },
) {
	const { size: requestedSize } = await params;
	if (!iconSizes.has(requestedSize)) {
		return new Response('Not found', { status: 404 });
	}

	const size = Number(requestedSize);
	const markSize = Math.round(size * 0.66);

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
			<BrandGlyph
				style={{
					width: markSize,
					height: markSize,
					color: '#ffffff',
				}}
			/>
		</div>,
		{ width: size, height: size },
	);
}
