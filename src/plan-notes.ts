export const PROTEIN_GOAL = 115;

export type Note = { title: string; intro?: string; rows?: [string, string][]; points?: string[] };

export const NOTES: Note[] = [
  {
    title: "Food",
    intro: "Lean bulk on 3,150–3,350 kcal a day, with 115–130 g protein.",
    rows: [
      ["Breakfast", "30–40 g protein"],
      ["Lunch", "30–40 g protein"],
      ["Dinner", "30–40 g protein"],
      ["Snack or shake", "20–30 g protein"],
    ],
    points: ["A sport session burns 400–600 kcal. Eat more that week, not less."],
  },
  {
    title: "When to adjust",
    rows: [
      ["Up 0.15–0.3 kg a week", "Keep going"],
      ["Flat for 2 weeks", "Add 200 kcal a day"],
      ["Up more than 0.5 kg a week", "Drop one carb or fat serving"],
      ["Lifts stall and weight is flat", "Eat more, do not add sets"],
      ["Belly grows, lifts do not", "Too much food or too little effort"],
    ],
  },
];
