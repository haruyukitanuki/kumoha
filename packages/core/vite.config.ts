import { createLibraryConfig } from "../../vite.config.shared.mjs";

const external = [/^@tanuden\/rudolf($|\/)/, /^socket\.io-client($|\/)/];

export default createLibraryConfig(__dirname, external);
