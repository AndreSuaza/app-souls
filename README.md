This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

### Colección y mazo de emotes del simulador

`GET /api/simulator/cosmetics` requiere el token del simulador en `Authorization: Bearer <token>`. Devuelve `items` con los cosméticos públicos y los desbloqueados por la cuenta, y `emoteDeck` con los IDs de los stickers equipados en orden. Cada elemento contiene `id`, `name`, `imageUrl`, `type`, `rarity` y `unlockedAt`. Esta última propiedad contiene la fecha de adquisición en formato ISO o `null` para los públicos que nunca se desbloquearon individualmente.

`PUT /api/simulator/cosmetics` recibe `{ "emoteDeck": ["<id>", "<id>"] }` con hasta seis IDs distintos de stickers disponibles. Guarda la selección para la cuenta autenticada y devuelve la colección y el mazo efectivo. Las posiciones libres se completan con los primeros stickers disponibles, primero por fecha de adquisición y después por fecha de creación para los públicos. `GET` aplica el mismo criterio a jugadores sin mazo y cuando algún sticker deja de estar disponible.

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Amigos del simulador

El servidor de juego consume `POST /api/simulator/friends` con el token de sesión del jugador y una firma de servicio derivada de `SIMULATOR_ADMIN_API_TOKEN`. Ambos servidores deben compartir esta última variable. Los enlaces de amistad usan `SIMULATOR_TOKEN_SECRET` y una versión aleatoria por usuario. Regenerar el enlace invalida la versión anterior.

Prisma guarda una relación por pareja en `SimulatorFriendship`. El estado indica quién envió la solicitud o quién bloqueó al otro jugador. `SimulatorSocialProfile` guarda la versión del enlace y la última desconexión. El índice sobre `members` permite consultar la lista por jugador. El servidor de juego se encarga de la presencia y las invitaciones a partidas.
