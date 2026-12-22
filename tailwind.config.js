/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50:"#effaf7",100:"#d7f2e7",500:"#0e9f7a",600:"#0b8266",700:"#096a54",900:"#063f33" }
      },
      boxShadow: { card: "0 8px 30px rgba(6,63,51,.08)" }
    }
  },
  plugins: []
};
