
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  try {
    const { ingredients = "" } = JSON.parse(event.body || "{}");
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: "Gemini API key is missing."
        })
      };
    }

    const ingredientText = ingredients.trim()
      ? `Available ingredients: ${ingredients}`
      : "No ingredients provided. Suggest a practical meal for today.";

    const prompt = `
You are MealMate AI.

${ingredientText}

Suggest one meal. Include:
1. Meal name
2. Description
3. Ingredients with quantities
4. Step-by-step cooking instructions
5. Preparation time

Use simple English and affordable ingredients.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: "gemini-3.5-flash-lite",
          input: prompt
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("GEMINI ERROR:", JSON.stringify(data));

      return {
        statusCode: 502,
        body: JSON.stringify({
          error: data.error?.message || "Gemini request failed."
        })
      };
    }

    const mealPlan = (data.steps || [])
      .filter(step => step.type === "model_output")
      .flatMap(step => step.content || [])
      .filter(item => item.type === "text")
      .map(item => item.text)
      .join("\n");

    if (!mealPlan) {
      return {
        statusCode: 502,
        body: JSON.stringify({
          error: "Gemini returned an empty response."
        })
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ mealPlan })
    };

  } catch (error) {
    console.error("MEAL PLAN ERROR:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message || "Unknown server error."
      })
    };
  }
};
