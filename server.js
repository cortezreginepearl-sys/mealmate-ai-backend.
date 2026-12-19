
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
    res.send("MealMate AI Backend is running!");
});

app.post("/api/meal-plan", async (req, res) => {
    try {
        const { ingredients } = req.body;

        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                error: "Gemini API key is not configured."
            });
        }

        const ingredientText =
            ingredients && ingredients.trim()
                ? `Available ingredients: ${ingredients}`
                : "No ingredients were provided. Suggest a practical meal for today.";

        const prompt = `
You are MealMate AI, a helpful meal planning assistant.

${ingredientText}

Suggest one suitable meal for today.

Include:
1. Meal name
2. Short description
3. Ingredients with quantities
4. Step-by-step cooking instructions
5. Preparation time

Use simple English and affordable, commonly available ingredients.
Return the answer in a clear and organized format.
`;

        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }]
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                error: "Gemini request failed."
            });
        }

        const mealPlan =
            data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!mealPlan) {
            return res.status(500).json({
                error: "No meal suggestion was generated."
            });
        }

        res.json({ mealPlan });

    } catch (error) {
        res.status(500).json({
            error: "Something went wrong."
        });
    }
});

app.listen(PORT, () => {
    console.log(`MealMate AI running on port ${PORT}`);
});
