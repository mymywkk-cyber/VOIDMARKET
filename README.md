# 3D TikTok Recharge

سوي لغة الموقع انكليزي و ضيف لغات اخرا و سوي قسم شحن تيك توك و اريدك تخلي صور للمنتجات و تسوي الموقع 3d

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4573b764-624d-44de-9444-6d77adc01216).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


## Deploy to Cloudflare Workers

This app uses server-side routes and functions, so deploy it as a **Cloudflare Worker**, not as a static Pages upload. See [CLOUDFLARE-DEPLOY-AR.md](./CLOUDFLARE-DEPLOY-AR.md) for the Arabic setup guide, required secrets, database setup, and CryptoDAX callback configuration.

```sh
npm install
npm run build
npx wrangler deploy
```
