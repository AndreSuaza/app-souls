"use client";

import Image from "next/image";
import { useSession } from "next-auth/react";
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa";
import { IoLogInOutline, IoLogOutOutline } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixTag } from "@/components/ui/six/SixTag";
import { signOutOnce } from "@/lib/client-sign-out";

const socialLinks = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/soulsinxtinction",
    Icon: FaInstagram,
    brandClassName: "bg-[linear-gradient(45deg,#f9ce34,#ee2a7b_50%,#6228d7)]",
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@soulsinxtinction",
    Icon: FaTiktok,
    brandClassName: "bg-black ring-1 ring-white/25",
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/soulsinxtinction",
    Icon: FaFacebookF,
    brandClassName: "bg-[#1877f2]",
  },
];

export function MaintenanceView() {
  const { data: session } = useSession();

  const handleSignOut = async () => {
    await signOutOnce("/mantenimiento");
  };

  return (
    <div className="relative isolate flex min-h-[100dvh] flex-col overflow-hidden bg-six-pulse px-5 py-6 font-display text-white sm:px-10">
      <span
        aria-hidden="true"
        className="absolute -left-24 bottom-0 -z-10 h-80 w-80 rounded-full bg-six-pink/50 blur-3xl motion-safe:animate-six-blob"
      />
      <Image
        src="/global/RuedaSouls.svg"
        alt=""
        aria-hidden="true"
        width={720}
        height={720}
        priority
        className="pointer-events-none absolute -right-40 top-1/2 -z-10 w-[560px] -translate-y-1/2 opacity-25 motion-safe:animate-six-turn sm:w-[720px]"
      />

      <header className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-3">
          <Image
            src="/global/RuedaSouls.svg"
            alt=""
            aria-hidden="true"
            width={44}
            height={44}
            className="h-11 w-11"
          />
          <span className="whitespace-nowrap text-lg font-extrabold tracking-[-0.04em] sm:text-xl">
            Souls In Xtinction
          </span>
        </span>

        {session ? (
          <SixButton
            title="Cerrar sesión"
            size="sm"
            variant="dark"
            icon={<IoLogOutOutline />}
            onClick={handleSignOut}
          >
            Cerrar sesión
          </SixButton>
        ) : (
          <SixButton
            href="/auth/login"
            title="Iniciar sesión"
            size="sm"
            icon={<IoLogInOutline />}
          >
            Iniciar sesión
          </SixButton>
        )}
      </header>

      <main className="my-auto max-w-3xl py-14">
        <SixTag>Volvemos pronto</SixTag>
        <h1 className="mt-5 text-[clamp(2.75rem,10vw,7rem)] font-extrabold leading-[0.88] tracking-[-0.06em] motion-safe:animate-six-wipe">
          Estamos en mantenimiento
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-snug text-white/85 sm:text-xl">
          Estamos mejorando el portal. Cartas, mazos y torneos vuelven en un
          rato; mientras tanto nos encuentras en redes.
        </p>

        <ul className="mt-8 flex gap-3">
          {socialLinks.map(({ name, href, Icon, brandClassName }) => (
            <li key={name}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={name}
                aria-label={name}
                className={`grid h-12 w-12 place-items-center rounded-full text-lg text-white transition duration-200 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${brandClassName}`}
              >
                <Icon aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </main>

      <p className="font-label text-xs text-white/70">
        © {new Date().getFullYear()} Souls In Xtinction · TCG colombiano
      </p>
    </div>
  );
}
