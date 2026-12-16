# Cakecraft Baker Bazaar

Create a modern, clean, and appetizing web application MVP for a custom cake marketplace called "CakeCraft" (in Russian interface language). The platform connects customers who design their dream dessert via a step-by-step constructor with verified pastry chefs (confectioners) who bid on these orders.



Use a warm, minimal aesthetic with soft pastel accents (cream, dusty rose, chocolate brown) and clean cards. Ensure the entire UI text is in Russian.



Include a top navigation bar with role switcher tabs so I can test both perspectives easily: "Я Заказчик" (Customer), "Я Кондитер" (Confectioner), and "Лента заказов" (Order Feed).



Build these core features and screens:



1. Interactive Cake Constructor ("Создать десерт" - Customer View):

- A multi-step visual form with a live summary preview card on the right side that updates dynamically as options are selected (showing a visual schematic/illustration of the cake layers and colors).

- Step 1: Dessert type (Бенто-торт, Классический торт, Муссовый торт, Капкейки) and Weight/Size.

- Step 2: Flavors & Filling (Шоколад, Ваниль, Красный бархат, Фисташка-малина, Сникерс, Манго-маракуйя).

- Step 3: Desired Texture/Consistency (Нежный и воздушный, Плотный и сытный, Муссовый/тающий, С хрустящим слоем).

- Step 4: Color Palette & Style (color picker circles for coating colors + style tags: Минимализм, Ягоды, Надпись, Акварель, 3D-декор) + Custom text input for inscription and deadline date.

- Button "Опубликовать заказ" (Publish Order), which adds the created dessert card to the public Order Feed with the status badge "Готов к заказу" (Ready for order).



2. Public Order Feed ("Лента заказов" - Confectioner View):

- Filterable grid of customer dessert cards showing the visual preview, flavors, texture, desired date, and status badge ("Готов к заказу" or "В обсуждении").

- Pre-populate the feed with 4 realistic sample orders in Brest, Belarus.

- Each card has a button "Взяться за заказ" (Take Order). Clicking it opens a modal where the confectioner enters their proposed price (in BYN) and a short message, which moves the order into discussion and opens the chat.



3. Deal Room & Chat ("Обсуждение заказа"):

- A split screen: on the left is the full cake specification card; on the right is a clean real-time chat between the Customer and the Verified Confectioner (show a green checkmark badge "ИП / Самозанятый подтвержден" next to the chef's name).

- Include two key action buttons at the top of the chat:

  - "Подтвердить заказ" (Confirm Deal - changes status to "В работе").

  - "Отказаться от сделки" (Cancel Deal - closes the chat, clears the chef assignment, and automatically returns the cake card back to the public Order Feed with the status "Готов к заказу").



4. Confectioner Verification Mockup ("Профиль кондитера"):

- A simple verification form where a chef can upload documents (Свидетельство ИП / Чек самозанятого НПД, Медицинская справка) to receive the "Проверенный мастер" badge.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/101e7ba9-cf98-45d9-ac8e-95d89952472c).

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
