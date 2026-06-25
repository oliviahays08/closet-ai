import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import sql from '@/app/api/utils/sql';

export async function POST(request: Request) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { destination, startDate, endDate, tripType, activities, weatherNote } =
    await request.json();

  // Fetch all user clothing items
  const items = await sql`
    SELECT id, category, sub_category, color, style, season, brand, image_url
    FROM clothing_items
    WHERE user_id = ${session.user.id}
    ORDER BY category, sub_category
  `;

  if (items.length === 0) {
    return Response.json(
      { error: 'No clothing items found. Add some items to your closet first!' },
      { status: 400 }
    );
  }

  const itemList = items
    .map(
      (item: any) =>
        `ID ${item.id}: ${item.color} ${item.sub_category} (${item.category}, ${item.style} style, ${item.season} season${item.brand ? `, ${item.brand}` : ''})`
    )
    .join('\n');

  const prompt = `You are a personal stylist and packing expert. Create an optimized packing list for this trip using ONLY the clothing items from the user's wardrobe.

TRIP DETAILS:
- Destination: ${destination}
- Dates: ${startDate} to ${endDate}
- Trip Type: ${tripType}
- Activities: ${activities || 'General sightseeing and leisure'}
- Weather/Notes: ${weatherNote || 'Typical weather for destination'}

USER'S WARDROBE (use these item IDs):
${itemList}

Create a smart packing list using only items from their wardrobe. Group items into these categories: Tops, Bottoms, Shoes, Outerwear, Accessories.

For each item selected, briefly explain WHY it was chosen (e.g., "versatile for both day trips and dinners", "essential for beach weather").

Also provide a "packing tips" section with 2-3 personalized tips based on the trip.

Return a JSON object with this structure:
{
  "tripSummary": "brief one-line summary of the trip packing strategy",
  "totalItems": number,
  "categories": [
    {
      "name": "Tops",
      "items": [
        { "itemId": 123, "reason": "why this item was selected" }
      ]
    }
  ],
  "packingTips": ["tip 1", "tip 2", "tip 3"]
}`;

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_CREATE_BASE_URL}/integrations/google-gemini-2-5-pro/`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ANYTHING_PROJECT_TOKEN}`,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        json_schema: {
          name: 'packing_list',
          schema: {
            type: 'object',
            properties: {
              tripSummary: { type: 'string' },
              totalItems: { type: 'number' },
              categories: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          itemId: { type: 'number' },
                          reason: { type: 'string' },
                        },
                        required: ['itemId', 'reason'],
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ['name', 'items'],
                  additionalProperties: false,
                },
              },
              packingTips: { type: 'array', items: { type: 'string' } },
            },
            required: ['tripSummary', 'totalItems', 'categories', 'packingTips'],
            additionalProperties: false,
          },
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini Error:', errorText);
    return Response.json({ error: 'Failed to generate packing list' }, { status: 500 });
  }

  const data = await response.json();
  const packingList = JSON.parse(data.choices[0].message.content);

  // Enrich items with full wardrobe data
  const itemMap = new Map(items.map((item: any) => [item.id, item]));
  const enrichedCategories = packingList.categories.map((cat: any) => ({
    ...cat,
    items: cat.items
      .map((entry: any) => {
        const wardrobeItem = itemMap.get(entry.itemId);
        if (!wardrobeItem) return null;
        return { ...entry, item: wardrobeItem };
      })
      .filter(Boolean),
  }));

  return Response.json({ ...packingList, categories: enrichedCategories });
}
