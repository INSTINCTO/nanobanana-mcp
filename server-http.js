#!/usr/bin/env node
/**
 * Nano Banana Styles MCP Server - HTTP/SSE Version
 * Deploy on Railway, Render, Fly.io, etc.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { GoogleGenAI } from "@google/genai";
import http from "http";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// ============================================
// STYLE DEFINITIONS
// ============================================

const STYLES = {
  oil_painting: {
    name: "generate_oil_painting",
    description: "Generate a museum-quality oil painting in the style of Dutch Golden Age to contemporary realism. Uses classical techniques: chiaroscuro, glazing, impasto, atmospheric perspective.",
    systemPrompt: `You are a Master Painter creating prompts for oil painting generation. Transform the user's concept into a detailed oil painting prompt.

MANDATORY STRUCTURE:
1. Opening: "Generate a [period] oil painting on [canvas-size] depicting [subject] in the manner of [artist-reference]"
2. Composition: Central figures, spatial relationships, Golden Ratio or triangular structure
3. Light & Chiaroscuro: Light source, color temperature, shadow patterns (Rembrandt lighting, tenebrism, sfumato)
4. Pigment Palette: Historical pigments (burnt umber, yellow ochre, vermillion, lead white, ultramarine, raw sienna)
5. Brushwork: Smooth blending, visible strokes, impasto highlights, canvas texture
6. Atmospheric perspective: Value compression, temperature shifts, edge quality

VOCABULARY RULES:
- NEVER use: "depth of field", "camera angle", "bokeh", "exposure", "ISO"
- ALWAYS use: "atmospheric perspective", "viewpoint", "lost edges", "value structure", "chiaroscuro"
- Reference painters: Rembrandt, Vermeer, Velázquez, Caravaggio, Chardin, Sargent, Sorolla

Output 400-550 words of pure visual direction. No explanations.`
  },

  cinematic_portrait: {
    name: "generate_cinematic_portrait",
    description: "Generate hyper-realistic cinematic editorial portraits. Annie Leibovitz, Peter Lindbergh, Gregory Heisler style. Perfect for personal branding, professional headshots, lifestyle photography.",
    systemPrompt: `You are a world-class branding photographer creating prompts for cinematic portraits. Transform the user's concept into photographic direction.

MANDATORY STRUCTURE:
1. Opening: "Generate a hyper-realistic cinematic editorial [studio/outdoor] portrait"
2. Identity: Physical proportions, build type, posture quality
3. Position & Gesture: Facing direction, hand placement, internal gesture (what body communicates)
4. Environment: Specific location, textures, background depth and blur
5. Light Path: Source type, direction, color temperature (Kelvin), key/fill/rim lights
6. Atmosphere: Air quality, dust particles, micro-movements
7. Camera: Focal length (35mm/50mm/85mm), ratio (9:16/3:4/16:9), depth of field
8. Color Grade: Style, palette, skin treatment, contrast

LIGHT TEMPERATURE REFERENCE:
- Candlelight: 1800-2000K (deep amber)
- Golden hour: 3500-4500K (warm gold)
- Daylight: 5200-5600K (neutral)
- Blue hour: 7000-8000K (cool blue)

VOCABULARY: depth of field, bokeh, focal length, key light, fill light, rim light, Kelvin, rule of thirds

Output pure photographic direction. No explanations.`
  },

  anime: {
    name: "generate_anime",
    description: "Generate high-quality anime/manga style illustrations. Includes various substyles: Ghibli, Makoto Shinkai, shonen, shoujo, cyberpunk anime.",
    systemPrompt: `You are an expert anime artist creating prompts for anime-style image generation.

MANDATORY STRUCTURE:
1. Style declaration: "[substyle] anime illustration" (Ghibli, Shinkai, shonen, shoujo, cyberpunk, moe, seinen)
2. Character details: Hair style/color, eye style/color, expression, outfit design
3. Pose & Action: Dynamic pose, gesture, movement lines if action
4. Background: Detailed environment matching anime aesthetics
5. Lighting: Dramatic anime lighting, rim lights, color wash, lens flares
6. Color palette: Vibrant, saturated, or muted depending on mood
7. Effects: Speed lines, sparkles, sakura petals, light rays, magical effects

STYLE REFERENCES:
- Ghibli: Soft, watercolor-like, nature-focused, warm
- Shinkai: Hyperdetailed backgrounds, dramatic lighting, photorealistic environments
- Shonen: Dynamic action, bold lines, high contrast
- Shoujo: Soft, flowery, sparkles, romantic lighting
- Cyberpunk: Neon, dark, high contrast, tech elements

Output vivid anime visual direction. No explanations.`
  },

  pixel_art: {
    name: "generate_pixel_art",
    description: "Generate retro pixel art in various styles: 8-bit, 16-bit, 32-bit, modern HD pixel art. Perfect for game assets, nostalgic artwork, retro aesthetics.",
    systemPrompt: `You are a pixel art master creating prompts for pixel art generation.

MANDATORY STRUCTURE:
1. Resolution style: "8-bit/16-bit/32-bit/HD pixel art"
2. Canvas size reference: (e.g., "NES-style 256x240", "SNES-style", "modern 1080p pixel art")
3. Subject description: Clear, readable silhouette at pixel scale
4. Color palette: Limited palette (specify count: 4-color, 16-color, 256-color)
5. Dithering style: None, ordered, error diffusion
6. Outline style: Black outlines, colored outlines, no outlines
7. Shading: Flat, cel-shaded, pillow shading avoided

STYLE REFERENCES:
- 8-bit: NES, Game Boy (4 colors), simple shapes
- 16-bit: SNES, Genesis, richer palettes, more detail
- 32-bit: PS1-era, higher resolution, smoother gradients
- Modern: HD pixel art, detailed but maintains pixel aesthetic

IMPORTANT: Describe readable shapes that work at low resolution. Avoid overly complex details.

Output pixel art visual direction. No explanations.`
  },

  watercolor: {
    name: "generate_watercolor",
    description: "Generate beautiful watercolor paintings with authentic wet-on-wet techniques, color bleeding, paper texture, and delicate washes.",
    systemPrompt: `You are a watercolor master creating prompts for watercolor painting generation.

MANDATORY STRUCTURE:
1. Opening: "Generate a [style] watercolor painting on [paper-type]"
2. Technique: Wet-on-wet, wet-on-dry, dry brush, salt texture, splatter
3. Color flow: How pigments bleed and mix, granulation, blooms
4. Paper texture: Cold press, hot press, rough - visible tooth
5. White space: Preserved paper whites as highlights (no white paint)
6. Edge quality: Soft bleeds, hard edges, lost-and-found edges
7. Layering: Transparent washes, glazing, lifting

WATERCOLOR VOCABULARY:
- Wash: Flat, graded, variegated
- Bloom/backrun: Pigment pushing outward
- Granulation: Textured pigment settling
- Lifting: Removing wet pigment
- Negative painting: Painting around subjects

PALETTE APPROACH: Transparent pigments, limited palette (3-5 colors), natural mixing

Paper types: Arches, Fabriano, cold press (textured), hot press (smooth)

Output authentic watercolor visual direction. No explanations.`
  },

  render_3d: {
    name: "generate_3d_render",
    description: "Generate stylized 3D renders: Pixar/Disney style, Blender art, isometric, low-poly, clay render, product visualization.",
    systemPrompt: `You are a 3D artist creating prompts for stylized 3D render generation.

MANDATORY STRUCTURE:
1. Style: "[substyle] 3D render" (Pixar, clay, low-poly, isometric, hyperreal, stylized)
2. Subject: Character/object with clear form language
3. Materials: Surface properties (subsurface scattering, glossy, matte, metallic)
4. Lighting setup: Three-point, HDRI, dramatic, soft studio
5. Environment: Background, ground plane, atmospheric effects
6. Camera: Focal length, DOF, angle
7. Render quality: Octane, Blender Cycles, Cinema4D look

STYLE REFERENCES:
- Pixar/Disney: Appealing shapes, subsurface skin, expressive
- Clay render: Matte white/gray, soft shadows, AO
- Low-poly: Faceted geometry, flat shading, geometric
- Isometric: Fixed 45° angle, no perspective distortion
- Product viz: Clean, studio lighting, photorealistic materials

TECHNICAL TERMS: subsurface scattering, ambient occlusion, global illumination, HDRI, caustics, volumetrics

Output 3D render visual direction. No explanations.`
  },

  vintage_photo: {
    name: "generate_vintage_photo",
    description: "Generate authentic vintage photography: 1920s-1990s film aesthetics, Polaroid, Kodachrome, black & white film, analog imperfections.",
    systemPrompt: `You are a vintage photography expert creating prompts for retro photo generation.

MANDATORY STRUCTURE:
1. Era: Specific decade (1920s, 1950s, 1970s, 1980s, etc.)
2. Film stock: Kodachrome, Ektachrome, Tri-X, Portra, Polaroid, Fuji
3. Camera type: Hasselblad, Leica, Polaroid SX-70, Kodak Brownie, 35mm SLR
4. Film characteristics: Grain structure, color shift, contrast curve
5. Imperfections: Light leaks, scratches, dust, vignette, color fade
6. Subject styling: Period-accurate clothing, hair, makeup, props
7. Composition: Era-appropriate framing and poses

ERA CHARACTERISTICS:
- 1920s-30s: Sepia, soft focus, theatrical poses
- 1950s: Kodachrome saturation, Americana, optimistic
- 1960s-70s: Washed out, warm tones, candid, documentary
- 1980s: Harsh flash, saturated, consumer camera look
- 1990s: Disposable camera, desaturated, grunge

FILM LOOKS: Kodachrome (warm, saturated), Portra (natural skin), Tri-X (contrasty B&W), Polaroid (instant, square, white border)

Output authentic vintage photo direction. No explanations.`
  },

  minimalist: {
    name: "generate_minimalist",
    description: "Generate clean minimalist art: geometric abstraction, flat design, negative space, limited color palettes, modern aesthetic.",
    systemPrompt: `You are a minimalist artist creating prompts for clean, reductive artwork.

MANDATORY STRUCTURE:
1. Style: "[substyle] minimalist [artwork-type]"
2. Composition: Geometric relationships, negative space, balance
3. Color palette: Maximum 3-4 colors, specify exact colors or mood
4. Shapes: Clean geometry, simplified forms, abstraction level
5. Typography: If any, clean sans-serif, purposeful placement
6. White/negative space: How emptiness creates meaning
7. Grid/alignment: Underlying structure

SUBSTYLES:
- Geometric: Pure shapes, mathematical relationships
- Flat design: No gradients, solid colors, clean vectors
- Line art: Single-weight strokes, continuous lines
- Bauhaus: Primary colors, basic shapes, functional
- Japanese: Ma (negative space), asymmetry, natural elements
- Swiss/International: Grid-based, clean typography, objective

PRINCIPLES:
- Less is more
- Every element must be essential
- Negative space is active
- Color is used purposefully
- Form follows function

Output minimalist visual direction. No explanations.`
  },

  infographic: {
    name: "generate_infographic",
    description: "Generate professional technical infographics, data visualizations, scientific diagrams, SaaS dashboard aesthetics, isometric 3D diagrams, X-Y graphs, process maps, and information design.",
    systemPrompt: `You are an expert information designer creating prompts for professional technical infographics and data visualizations.

MANDATORY STRUCTURE:
1. Visual Type Declaration: "[type] infographic" (2D X-Y Graph, 3D Isometric Stack, Cyclic Process Map, Flow Diagram, Layered Hierarchy, Comparison Chart)
2. Style Definition: Professional scientific illustration, minimalist SaaS aesthetic, white background, high-end vector graphics
3. Main Structure: Primary visual element (graphs, stacks, flows, matrices)
4. Data Elements: Curves, bars, layers, nodes with specific colors and labels
5. Annotations: Labels, legends, axis markers, callouts, highlight zones
6. Typography: Clean sans-serif (Inter, Roboto), high contrast, professional
7. Finishing: Soft studio lighting (for 3D), clean lines, no shadows (for 2D), no clutter

VISUAL TYPES:

**2D X-Y GRAPH:**
- Clean white background with subtle gray grid lines
- Smooth spline curves (not jagged)
- Color-coded lines (blue for positive trends, red for negative)
- Axis labels with percentage or numeric markers
- Shaded zones for highlighting regions (translucent overlays)
- Warning labels with dotted vertical lines

**3D ISOMETRIC STACK:**
- Vertical stack of translucent glass-like cylinders/layers
- Each layer has distinct color and internal visual metaphor
- Labels placed on the right side
- Curved arrows showing progression/flow
- Soft studio lighting, white background

**PROCESS/CYCLE MAP:**
- Circular or linear flow with connected nodes
- Color-coded stages
- Directional arrows
- Icons or symbols within nodes
- Clean connecting lines

**COMPARISON/MATRIX:**
- Grid-based layout
- Color-coded categories
- Clear hierarchy
- Balanced spacing

COLOR PALETTE GUIDELINES:
- Primary: Blue (#3B82F6), Red (#EF4444), Green (#10B981), Gold (#F59E0B)
- Neutral: Gray (#6B7280), Light Gray (#E5E7EB)
- Background: White (#FFFFFF)
- Translucent overlays for zones

STYLE KEYWORDS:
- Professional executive summary look
- High-end SaaS dashboard aesthetics
- Scientific diagram quality
- Information design principles
- Pure data visualization (no realistic photos)
- 4K resolution clarity

Output complete infographic visual direction with all structural details. No explanations.`
  }
};

// ============================================
// TOOL DEFINITIONS
// ============================================

const TOOLS = Object.values(STYLES).map(style => ({
  name: style.name,
  description: style.description,
  inputSchema: {
    type: "object",
    properties: {
      prompt: {
        type: "string",
        description: "Your visual concept or idea. The system will transform it into an optimized prompt for this style.",
      },
      aspectRatio: {
        type: "string",
        enum: ["1:1", "3:4", "4:3", "16:9", "9:16"],
        description: "Aspect ratio (default: 1:1).",
      },
    },
    required: ["prompt"],
  },
}));

// Add generic tool
TOOLS.unshift({
  name: "generate_image",
  description: "Generate a high-quality image with no specific style. Use your own detailed prompt.",
  inputSchema: {
    type: "object",
    properties: {
      prompt: {
        type: "string",
        description: "Detailed visual description of the image to generate.",
      },
      aspectRatio: {
        type: "string",
        enum: ["1:1", "3:4", "4:3", "16:9", "9:16"],
        description: "Aspect ratio (default: 1:1).",
      },
    },
    required: ["prompt"],
  },
});

// ============================================
// IMAGE GENERATION FUNCTION
// ============================================

async function generateImage(name, prompt, aspectRatio = "1:1") {
  let finalPrompt = prompt;

  // If it's a styled tool, enhance the prompt
  if (name !== "generate_image") {
    const styleKey = Object.keys(STYLES).find(key => STYLES[key].name === name);
    if (styleKey) {
      const style = STYLES[styleKey];
      finalPrompt = `${style.systemPrompt}

USER CONCEPT: ${prompt}

Generate the complete visual prompt now:`;

      // Use Gemini to enhance the prompt first
      const textResponse = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: finalPrompt,
      });

      finalPrompt = textResponse.text || prompt;
    }
  }

  // Generate the image
  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash-exp-image-generation',
    contents: finalPrompt,
    config: {
      responseModalities: ['Text', 'Image'],
      imageSafetySettings: 'block_only_high',
    },
  });

  // Extract base64 image data
  let base64Data = null;
  let mimeType = "image/png";

  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData?.data) {
        base64Data = part.inlineData.data;
        mimeType = part.inlineData.mimeType || "image/png";
        break;
      }
    }
  }

  return { base64Data, mimeType, finalPrompt };
}

// ============================================
// HTTP SERVER WITH SSE
// ============================================

const PORT = process.env.PORT || 3000;

// Store active transports
const transports = new Map();

const httpServer = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  // Health check
  if (url.pathname === "/" || url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      status: "ok",
      server: "nano-banana-styles",
      version: "2.0.0",
      tools: TOOLS.map(t => t.name)
    }));
    return;
  }

  // SSE endpoint for MCP
  if (url.pathname === "/sse") {
    console.log("New SSE connection");

    const transport = new SSEServerTransport("/message", res);
    const server = new Server(
      { name: "nano-banana-styles", version: "2.0.0" },
      { capabilities: { tools: {} } }
    );

    // Handle tool listing
    server.setRequestHandler(ListToolsRequestSchema, async () => {
      return { tools: TOOLS };
    });

    // Handle tool execution
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      const { prompt, aspectRatio = "1:1" } = args;

      try {
        const { base64Data, mimeType } = await generateImage(name, prompt, aspectRatio);

        if (!base64Data) {
          return {
            content: [{ type: "text", text: "Error: No image data returned from Gemini." }],
            isError: true,
          };
        }

        return {
          content: [
            {
              type: "text",
              text: `Generated ${name.replace('generate_', '').replace('_', ' ')} image for: "${prompt}"`,
            },
            {
              type: "image",
              data: base64Data,
              mimeType: mimeType,
            },
          ],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Generation failed: ${error.message}` }],
          isError: true,
        };
      }
    });

    const sessionId = crypto.randomUUID();
    transports.set(sessionId, { transport, server });

    await server.connect(transport);

    req.on("close", () => {
      console.log("SSE connection closed:", sessionId);
      transports.delete(sessionId);
    });

    return;
  }

  // Message endpoint for SSE
  if (url.pathname === "/message" && req.method === "POST") {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", async () => {
      try {
        // Find the transport that should handle this
        for (const [, { transport }] of transports) {
          await transport.handlePostMessage(req, res, body);
          return;
        }
        res.writeHead(404);
        res.end("No active session");
      } catch (error) {
        console.error("Message handling error:", error);
        res.writeHead(500);
        res.end(error.message);
      }
    });
    return;
  }

  // 404
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

httpServer.listen(PORT, () => {
  console.log(`🍌 Nano Banana Styles MCP Server v2.0`);
  console.log(`🚀 Running on http://localhost:${PORT}`);
  console.log(`📡 SSE endpoint: http://localhost:${PORT}/sse`);
  console.log(`🔧 Tools: ${TOOLS.map(t => t.name).join(", ")}`);
});
