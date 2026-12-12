import Link from 'next/link';
import { Brand } from '@/components/shared/Brand';
import { AuthForm } from '@/components/shared/AuthForm';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

export default function HospitalLoginPage() {
	return (
		<div className="min-h-screen bg-[#f8f9ff]">
			<header className="border-b border-slate-200 bg-white px-5 py-3">
				<div className="mx-auto flex max-w-5xl items-center justify-between">
					<Brand />
					<div className="flex items-center gap-3">
						<Link
							href="/"
							className="text-xs font-bold text-slate-500"
						>
							Back to home
						</Link>
						<ThemeToggle />
					</div>
				</div>
			</header>
			<main className="px-5 py-12">
				<AuthForm
					portal="staffMember"
					mode="login"
				/>
			</main>
		</div>
	);
}
