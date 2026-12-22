'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '@/components/shared/LanguageProvider';

type ModalProps = {
	title: string;
	description?: string;
	onClose: () => void;
	closeDisabled?: boolean;
	closeOnBackdrop?: boolean;
	size?: 'default' | 'wide';
	children: ReactNode;
};

export function Modal({
	title,
	description,
	onClose,
	closeDisabled = false,
	closeOnBackdrop = true,
	size = 'default',
	children,
}: ModalProps) {
	const { t } = useI18n();
	const titleId = useId();
	const descriptionId = useId();

	useEffect(() => {
		const previousBodyOverflow = document.body.style.overflow;
		const previousDocumentOverflow = document.documentElement.style.overflow;

		document.body.style.overflow = 'hidden';
		document.documentElement.style.overflow = 'hidden';

		return () => {
			document.body.style.overflow = previousBodyOverflow;
			document.documentElement.style.overflow = previousDocumentOverflow;
		};
	}, []);

	return (
		<div
			className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-y-auto overscroll-contain bg-slate-950/50 p-4"
			onClick={(event) => {
				event.stopPropagation();
				if (
					closeOnBackdrop
					&& event.target === event.currentTarget
					&& !closeDisabled
				) {
					onClose();
				}
			}}
		>
			<section
				role="dialog"
				aria-modal="true"
				aria-labelledby={titleId}
				aria-describedby={description ? descriptionId : undefined}
				className={`max-h-[calc(100dvh-2rem)] w-full overflow-y-auto overscroll-contain rounded-2xl bg-white p-6 shadow-xl ${
					size === 'wide'
						? 'max-w-5xl'
						: 'max-w-md'
				}`}
			>
				<div className="flex items-start justify-between gap-4">
					<div>
						<h2
							id={titleId}
							className="text-lg font-extrabold"
						>
							{title}
						</h2>
						{description && (
							<p
								id={descriptionId}
								className="mt-2 text-sm text-slate-500"
							>
								{description}
							</p>
						)}
					</div>
					<button
						type="button"
						aria-label={t('Close dialog')}
						disabled={closeDisabled}
						onClick={onClose}
						className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-60"
					>
						<X
							aria-hidden="true"
							className="h-5 w-5"
						/>
					</button>
				</div>
				{children}
			</section>
		</div>
	);
}
