import {defineArrayMember, defineField, defineType} from "sanity";

import {MethodStepsImportInput, RecipeStructureImportInput} from "@/sanity/components/RecipeStructureImportInput";
import {
  localizedRichTextField,
  localizedStringField,
} from "@/sanity/schemaTypes/localized";

const cuisineOptions = [
  "Chinese",
  "Korean",
  "Malaysian",
  "Fusion",
  "Japanese",
  "Other",
];

const ingredientFields = [
  defineField({
    name: "quantity",
    title: "Quantity",
    type: "number",
    validation: (rule) => rule.min(0),
  }),
  defineField({
    name: "unit",
    title: "Shared unit fallback",
    description:
      "Existing shared unit kept for compatibility. Use Localized unit label below when English and Norwegian should differ, for example tbsp / ss.",
    type: "string",
  }),
  defineField({
    name: "unitLabel",
    title: "Localized unit label (English + Norwegian)",
    description:
      "Optional display unit per language. Useful for translating tbsp, tsp, cup, clove, bunch, etc. Leave blank for language-neutral units such as g or ml.",
    type: "object",
    fields: [
      defineField({name: "en", title: "English unit label", type: "string"}),
      defineField({name: "no", title: "Norwegian unit label", type: "string"}),
    ],
  }),
  defineField({
    name: "name",
    title: "Ingredient name (English + Norwegian)",
    description:
      "Open this field to enter the English and Norwegian display names shown in the ingredients list.",
    type: "object",
    fields: [
      defineField({name: "en", title: "English ingredient name", type: "string"}),
      defineField({name: "no", title: "Norwegian ingredient name", type: "string"}),
    ],
  }),
  defineField({
    name: "note",
    title: "Optional ingredient note (English + Norwegian)",
    description:
      "Open this field to enter optional English and Norwegian notes, for example finely sliced or toasted.",
    type: "object",
    fields: [
      defineField({name: "en", title: "English ingredient note", type: "string"}),
      defineField({name: "no", title: "Norwegian ingredient note", type: "string"}),
    ],
  }),
  defineField({
    name: "filterKey",
    title: "Ingredient filter key",
    description:
      "Normalized ingredient identifier for recipe filtering. Use lowercase singular slugs such as spring-onion, soy-sauce, kimchi, egg. Keep this stable even if display names change.",
    type: "string",
    validation: (rule) =>
      rule
        .required()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
          name: "slug",
          invert: false,
        })
        .error("Use lowercase letters/numbers separated by hyphens."),
  }),
];

function prepareIngredientPreview({
  quantity,
  unit,
  unitLabel,
  title,
  note,
  filterKey,
}: {
  quantity?: number;
  unit?: string;
  unitLabel?: {en?: string; no?: string};
  title?: string | {en?: string; no?: string};
  note?: string | {en?: string; no?: string};
  filterKey?: string;
}) {
  const resolvedUnit = unitLabel?.en || unit;
  const amount = [quantity, resolvedUnit].filter(Boolean).join(" ");
  const resolvedTitle = typeof title === "object" ? title.en : title;
  const norwegianTitle = typeof title === "object" ? title.no : undefined;
  const norwegianUnit = unitLabel?.no || unit;
  const resolvedNote = typeof note === "object" ? note.en : note;
  const norwegianStatus =
    norwegianTitle && norwegianUnit ? "Norwegian added" : "Norwegian missing";

  return {
    title: [amount, resolvedTitle].filter(Boolean).join(" "),
    subtitle: [norwegianStatus, filterKey, resolvedNote]
      .filter(Boolean)
      .join(" | "),
  };
}

function plainTextFromBlocks(blocks: unknown) {
  if (!Array.isArray(blocks)) {
    return "";
  }

  return blocks
    .map((block) => {
      if (!block || typeof block !== "object" || !("children" in block)) {
        return "";
      }

      const children = (block as {children?: {text?: string}[]}).children;

      return children
        ?.map((child) => child.text)
        .filter(Boolean)
        .join("");
    })
    .filter(Boolean)
    .join(" ");
}

const ingredientArrayMember = defineArrayMember({
  name: "ingredient",
  title: "Ingredient",
  type: "object",
  fields: ingredientFields,
  preview: {
    select: {
      quantity: "quantity",
      unit: "unit",
      unitLabel: "unitLabel",
      title: "name",
      note: "note",
      filterKey: "filterKey",
    },
    prepare: prepareIngredientPreview,
  },
});

export const recipeType = defineType({
  name: "recipe",
  title: "Recipe",
  type: "document",
  fields: [
    localizedStringField("title", "Recipe title"),
    defineField({
      name: "slug",
      title: "Shared slug",
      description:
        "Current public recipe URL slug used for both languages. Keep this stable until localized slugs are ready to replace it.",
      type: "slug",
      options: {
        source: "title.en",
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "localizedSlug",
      title: "Localized slugs",
      description:
        "Optional future-ready URL slugs per language. Shared slug still works as the fallback for phase 1.",
      type: "object",
      fields: [
        defineField({
          name: "en",
          title: "English slug",
          type: "slug",
          options: {source: "title.en", maxLength: 96},
        }),
        defineField({
          name: "no",
          title: "Norwegian slug",
          type: "slug",
          options: {source: "title.no", maxLength: 96},
        }),
      ],
    }),
    defineField({
      name: "cuisine",
      title: "Localized cuisine",
      description:
        "Preferred cuisine taxonomy for filtering and bilingual display. Create or select a Cuisine document with English and Norwegian names.",
      type: "reference",
      to: [{type: "cuisine"}],
    }),
    defineField({
      name: "cuisineType",
      title: "Legacy cuisine type",
      description:
        "Legacy fixed dropdown used as a fallback while cuisine references are being migrated.",
      type: "string",
      options: {
        list: cuisineOptions.map((title) => ({title, value: title})),
        layout: "dropdown",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "difficulty",
      title: "Difficulty",
      type: "string",
      options: {
        list: [
          {title: "Easy", value: "Easy"},
          {title: "Medium", value: "Medium"},
          {title: "Deep Dive", value: "Deep Dive"},
        ],
        layout: "radio",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "prepTime",
      title: "Prep time in minutes",
      type: "number",
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: "cookTime",
      title: "Cook time in minutes",
      type: "number",
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: "servings",
      title: "Servings",
      type: "number",
      validation: (rule) => rule.required().integer().min(1),
    }),
    defineField({
      name: "heroImage",
      title: "Hero image",
      type: "image",
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: "alt",
          title: "Alt text",
          type: "string",
          validation: (rule) => rule.required(),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "gallery",
      title: "Photo gallery",
      type: "array",
      of: [
        defineArrayMember({
          name: "galleryImage",
          title: "Gallery image",
          type: "image",
          options: {
            hotspot: true,
          },
          fields: [
            defineField({
              name: "alt",
              title: "Alt text",
              type: "string",
              validation: (rule) => rule.required(),
            }),
          ],
        }),
      ],
    }),
    localizedRichTextField("intro", "Short description / intro", {
      description: "Personal, conversational, and why you love this dish.",
    }),
    defineField({
      name: "recipeStructureImportText",
      title: "Paste ingredient + method draft",
      description:
        "Optional helper for recipe entry. Paste rough ingredients and method text, preview the parsed structure, then import only ingredients/groups and method steps into either English or Norwegian fields. This does not publish.",
      type: "text",
      rows: 14,
      components: {
        input: RecipeStructureImportInput,
      },
    }),
    defineField({
      name: "ingredients",
      title: "Ingredients (English + Norwegian names)",
      description:
        "Use this for simple recipes with one flat ingredient list. For recipes with sections, use Ingredient groups instead.",
      type: "array",
      of: [ingredientArrayMember],
    }),
    defineField({
      name: "ingredientGroups",
      title: "Ingredient groups",
      description:
        "Optional structured ingredient sections for recipes that need them, such as Burger Patties, Garnish, or Other Essentials. Leave empty to use the flat ingredient list.",
      type: "array",
      of: [
        defineArrayMember({
          name: "ingredientGroup",
          title: "Ingredient group",
          type: "object",
          fields: [
            localizedStringField("groupTitle", "Group title", {
              description:
                "Localized section heading shown above this group of ingredients.",
            }),
            defineField({
              name: "ingredients",
              title: "Ingredients",
              type: "array",
              of: [ingredientArrayMember],
              validation: (rule) => rule.min(1),
            }),
          ],
          preview: {
            select: {
              title: "groupTitle.en",
              norwegianTitle: "groupTitle.no",
              ingredients: "ingredients",
            },
            prepare({title, norwegianTitle, ingredients}) {
              const count = Array.isArray(ingredients) ? ingredients.length : 0;

              return {
                title: title || "Ingredient group",
                subtitle: [
                  norwegianTitle ? "Norwegian added" : "Norwegian missing",
                  `${count} ingredient${count === 1 ? "" : "s"}`,
                ].join(" | "),
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: "methodStepsImportText",
      title: "Paste method steps",
      description: "Paste the full method, preview the steps, then import them into English or Norwegian.",
      type: "text",
      components: {input: MethodStepsImportInput},
    }),
    defineField({
      name: "methodSteps",
      title: "Method steps (English + Norwegian)",
      description:
        "Paste the method above or edit each step here. Norwegian recipe pages only render when Norwegian method content exists.",
      type: "array",
      of: [
        defineArrayMember({
          name: "methodStep",
          title: "Method step",
          type: "object",
          fields: [
            localizedStringField("heading", "Section heading (optional)", {
              description: "Enter a heading on the first step of a section. Leave it blank on following steps until a new section begins.",
            }),
            localizedRichTextField("content", "Step text (English + Norwegian)", {
              description:
                "Open this field to enter English step text and Norwegian step text.",
              simple: true,
            }),
          ],
          preview: {
            select: {
              heading: "heading",
              blocks: "content",
            },
            prepare({heading, blocks}) {
              const englishBlocks =
                blocks && !Array.isArray(blocks) ? blocks.en : blocks;
              const norwegianBlocks =
                blocks && !Array.isArray(blocks) ? blocks.no : undefined;
              const title = plainTextFromBlocks(englishBlocks);
              const hasNorwegian = Boolean(plainTextFromBlocks(norwegianBlocks));

              return {
                title: heading?.en || heading?.no || title || "Method step",
                subtitle: hasNorwegian ? "Norwegian added" : "Norwegian missing",
              };
            },
          },
        }),
      ],
      validation: (rule) => rule.required().min(1),
    }),
    localizedRichTextField("tipsAndNotes", "Tips & notes", {
      description:
        "Use this for extra context, substitutions, storage notes, or serving ideas.",
    }),
    localizedRichTextField("lifeStory", "The life story you didn't ask for", {
      description:
        "Optional narrative section shown below the photo gallery. Supports headings, lists, links, emphasis, and inline images.",
      images: true,
    }),
    defineField({
      name: "guidanceCards",
      title: "Recipe guidance photo cards",
      description:
        "Optional cooking-help cards for this recipe only, such as texture cues, folding/rolling notes, doneness checks, or prep visuals. Leave empty to show nothing.",
      type: "array",
      of: [
        defineArrayMember({
          name: "recipeGuidanceCard",
          title: "Recipe guidance card",
          type: "object",
          fields: [
            defineField({
              name: "image",
              title: "Guidance image",
              description: "Use a specific visual cue that helps with this recipe.",
              type: "image",
              options: {hotspot: true},
              fields: [
                defineField({
                  name: "alt",
                  title: "Alt text",
                  type: "string",
                  validation: (rule) => rule.required(),
                }),
              ],
              validation: (rule) => rule.required(),
            }),
            localizedStringField("title", "Guidance title", {
              description:
                "Short recipe-help title, for example Sauce texture, Fold like this, or When the rice is ready.",
            }),
            localizedRichTextField("body", "Guidance body", {
              description:
                "Optional supporting copy for the visual cue. Keep this practical and recipe-specific.",
              simple: true,
            }),
          ],
          preview: {
            select: {
              title: "title.en",
              media: "image",
            },
            prepare({title, media}) {
              return {
                title: title || "Recipe guidance card",
                media,
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: "recipeVideo",
      title: "Recipe video (MP4)",
      type: "file",
      options: {accept: "video/mp4"},
      description: "Upload your original MP4 for playback on Born to Feast. Use H.264 video with AAC audio. This takes priority over the Video URL.",
    }),
    defineField({
      name: "tiktokUrl",
      title: "Video URL",
      description: "Paste a direct MP4, Instagram Reel, TikTok or YouTube link. Instagram may require visitors to open its app. Upload an MP4 above for reliable on-page playback.",
      type: "url",
      validation: (rule) => rule.uri({scheme: ["http", "https"]}),
    }),
    defineField({
      name: "tags",
      title: "Tags",
      description:
        "Optional editorial tags for mood, format, diet, or practical use. Tags are not cuisine (use Cuisine), not difficulty (use Difficulty), and not ingredients (use ingredient filter keys). Use lowercase hyphenated tags such as weeknight, comfort-food, one-pot, spicy, vegetarian.",
      type: "array",
      of: [defineArrayMember({type: "string"})],
      options: {
        layout: "tags",
      },
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "publishedAt",
      title: "Published date",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
  ],
  orderings: [
    {
      title: "Published date, newest first",
      name: "publishedAtDesc",
      by: [{field: "publishedAt", direction: "desc"}],
    },
  ],
  preview: {
    select: {
      title: "title",
      subtitle: "cuisineType",
      media: "heroImage",
    },
    prepare({title, subtitle, media}) {
      const resolvedTitle =
        typeof title === "object" && title ? title.en : title;

      return {
        title: resolvedTitle || "Recipe",
        subtitle,
        media,
      };
    },
  },
});
