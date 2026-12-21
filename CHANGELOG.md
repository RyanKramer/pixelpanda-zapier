## 1.2.1

- Image URL fields now accept a list of URLs (for example every image of a Shopify product) and use the first one, instead of failing the step.

## 1.2.0

* New action create/product_photos_from_url: one image URL in, lifestyle/studio scene photos out — no product setup.
* New action create/ad_pack_from_url: paste a product page URL, get scene photos + UGC video + 8 static ads + captions.
* New search search/find_ad_pack to collect a finished ad pack.

## 1.1.0

* New actions: Remove Background, Make Transparent, Enhance Photo, Unblur, Remove Text, Edit Image With AI, Replace Background, Apply Art Style, Colorize, Convert Format, Image to Prompt, Create Product, Generate Product Scenes, Generate Product Photo With Model, Generate Virtual Try-On, Generate Avatar, Generate UGC Video.
* New searches: Find Product, Find Avatar, Find Generation Job, Find Video Job, Find Avatar Job.
* New trigger: Generation Job Completed.
* Update create/upscale_image: now returns a hosted result URL instead of base64, adds 8x scale and quality modes; the Image URL field is unchanged so existing Zaps keep working.
* Clearer errors: invalid key prompts a reconnect, insufficient credits is reported by name.

## 1.0.0

Initial release to public.
