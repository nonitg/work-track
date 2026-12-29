export const PROTEIN_GOAL = 115;

export type Note = { title: string; intro?: string; rows?: [string, string][]; points?: string[] };

export const NOTES: Note[] = [
  {
    title: "Short on time",
    intro: "Keep these in order. Drop from the bottom.",
    points: [
      "Ankle mobility every day",
      "Sleep 8–9 hours",
      "The four main days: Mon, Tue, Thu, Fri",
      "At least 115 g protein a day",
      "The Wednesday ruck",
      "Sport",
      "Wednesday accessory work",
    ],
  },
  {
    title: "Wednesday ruck",
    intro: "Ruck first, accessory work after. 40–50 minutes, moderate: finish worked, not destroyed.",
    rows: [
      ["Weighted ruck", "30–60 min"],
      ["Incline treadmill walk", "30–60 min"],
      ["Stair machine", "20–40 min"],
      ["Outdoor hill walk", "30–75 min"],
      ["Easy hike", "45–90 min"],
    ],
    points: [
      "Start at 6–8 kg. Add 1 kg every 2 weeks, up to about 12 kg.",
      "Use the hip belt and sternum strap so the load sits on your hips.",
      "Pick a route with real descents. Downhill under load is what hiking demands.",
    ],
  },
  {
    title: "Sport",
    intro: "Best on Tuesday, Friday or Saturday, when your legs are fresh.",
    rows: [
      ["Badminton", "60–90 min"],
      ["Pickleball", "60–90 min"],
      ["Pickup basketball", "45–90 min"],
      ["Sprints and agility instead", "30 min"],
    ],
    points: [
      "No basketball the day after Lower B. Landing control is at its worst then.",
      "Face pulls, rear-delt flys and reverse wrist curls protect your shoulders and elbows for racket sport.",
    ],
  },
  {
    title: "Ankle mobility",
    intro: "Every day.",
    rows: [
      ["Knee-to-wall ankle rocks", "2 × 10–15 each side"],
      ["Straight-knee calf stretch", "2 × 45–60 s each side"],
      ["Bent-knee soleus stretch", "2 × 45–60 s each side"],
      ["Tibialis raises", "2–3 × 15–25"],
      ["Slow calf raises, deep pause", "2–3 × 8–12"],
    ],
  },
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
