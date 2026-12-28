# Bechedaw.com: Server

The API of Bechedaw, a community marketplace for pre-owned goods in Bangladesh. It is built with Express, TypeScript and MongoDB. The website is in a separate repository.

## Purpose

This server keeps the rules of the marketplace: who can sell, which listings are public, and when an order is really paid. The website only shows what this server allows.

## Links

- **Live API:** https://bechedaw-server-one.vercel.app
- **Live site:** https://bechedaw-red.vercel.app
- **Client repository:** https://github.com/Irtisam99/BecheDaw

The test logins for all three roles are in the README of the client.

## Key features

- **JWT login checks:** every private route checks the BetterAuth token with its public keys, and reads the user again, so a ban works at once
- **Three roles:** separate middleware for admins, approved sellers and buyers
- **Search:** filters, sorting and pages are done by MongoDB
- **Payments with SSLCommerz:** the price comes from the database, each payment is checked with SSLCommerz, and one order can't be paid twice
- **Statistics:** aggregation pipelines for all three dashboards
- **Checked input:** Zod checks everything that comes in
- **Notifications** for sellers, buyers and admins

## Main routes

| Address | What it is for |
| --- | --- |
| `/listings` | Browse, create, edit, approve and feature listings |
| `/categories` | Public categories, and managing them |
| `/orders` | Purchases, sales, shipping and refunds |
| `/payments` | Checkout, answers of SSLCommerz, and payment history |
| `/reviews` | Reviews and testimonials |
| `/users` | Profile, wishlist, bans and seller status |
| `/seller-applications` | Applying to become a seller, and the decision |
| `/stats` | Numbers for the three dashboards |
| `/notifications` | Messages in the bell |
| `/contact` | Messages from the contact page |

## npm packages

| Package | What it does here |
| --- | --- |
| `express` | The server and its routes |
| `mongodb` | The database |
| `zod` | Checks the input |
| `jose` | Checks the login token (JWT) |
| `cors` | Lets only our website read the answers in a browser |
| `dotenv` | Reads the `.env` file |
| `typescript` | Finds mistakes with `npm run typecheck` |

## Run it on your computer

You need Node.js 24 or newer, because Node runs the TypeScript files directly.

1. Install the packages: `npm install`
2. Make a `.env` file in this folder:

   | Name | What it is |
   | --- | --- |
   | `PORT` | `8000` |
   | `CLIENT_URL` | Address of the website, like `http://localhost:3000` |
   | `SERVER_URL` | Address of this server, like `http://localhost:8000` |
   | `MONGODB_URI` | Connection string of MongoDB Atlas |
   | `SSL_STORE_ID`, `SSL_STORE_PASSWORD` | From the SSLCommerz sandbox |
   | `SSL_IS_LIVE` | `false` for the sandbox |

3. Start the server: `npm run dev`

## Folders

```
server.ts       starts the server
src/
  app.ts        connects all the parts
  config/       database connection and price limits
  middleware/   login, role and error checks
  modules/      one folder for each topic: route, controller, service, validation
  utils/        small shared helpers
```
