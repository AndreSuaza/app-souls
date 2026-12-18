import Image from "next/image";
import { IoLogInOutline, IoPersonAddOutline } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";
import { SixTag } from "@/components/ui/six/SixTag";

const rewards = [
  {
    title: "Avatares y banners",
    text: "Cosméticos para personalizar tu perfil.",
  },
  {
    title: "Puntos de victoria",
    text: "Los PV se canjean por recompensas en el torneo nacional.",
  },
  {
    title: "Premios físicos",
    text: "Se entregan en tu hobby center.",
  },
];

// Explicación del pase para quien aún no tiene cuenta.
export const HomeBattlePassIntro = () => (
  <section className="relative isolate overflow-hidden rounded-[2rem] bg-six-night text-white lg:rounded-[3rem]">
    <Image
      src="/battle-pass/pase-de-batalla.jpg"
      alt=""
      aria-hidden="true"
      fill
      sizes="(min-width: 1024px) 700px, 100vw"
      className="-z-20 object-cover object-left opacity-55 lg:left-auto lg:w-[55%] lg:[mask-image:linear-gradient(90deg,transparent,#000_45%)]"
    />
    <span
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-gradient-to-t from-six-night via-six-night/80 to-six-night/40 lg:bg-gradient-to-r lg:from-six-night lg:via-six-night/85 lg:to-transparent"
    />

    <div className="max-w-3xl px-5 py-10 sm:px-10 lg:px-14 lg:py-16">
      <SixTag>Gratis con tu cuenta</SixTag>
      <h2 className="mt-3 text-[clamp(2.5rem,6vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.05em]">
        Pase de batalla
      </h2>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/85">
        Cada torneo oficial que terminas te sube un nivel del pase, y cada
        nivel desbloquea una recompensa. Solo necesitas una cuenta en la web
        para que tus torneos empiecen a contar.
      </p>

      <ul className="mt-7 grid gap-3 sm:grid-cols-3">
        {rewards.map((reward) => (
          <li
            key={reward.title}
            className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm"
          >
            <span className="block text-lg font-extrabold leading-tight tracking-[-0.03em] text-six-yel">
              {reward.title}
            </span>
            <span className="mt-1 block text-sm leading-snug text-white/80">
              {reward.text}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap gap-2.5">
        <SixButton
          href="/auth/register"
          title="Crear una cuenta en Souls In Xtinction"
          icon={<IoPersonAddOutline />}
        >
          Crear mi cuenta
        </SixButton>
        <SixButton
          href="/auth/login"
          title="Iniciar sesión"
          variant="dark"
          icon={<IoLogInOutline />}
        >
          Ya tengo cuenta
        </SixButton>
      </div>
    </div>
  </section>
);
