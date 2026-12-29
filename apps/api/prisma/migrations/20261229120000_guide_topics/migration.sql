-- A guide's subject and writer. They sit on the article: a change shows on the web without a publish.
CREATE TYPE "GuideTopic" AS ENUM ('ROAD_TRIPS', 'LICENCE_LAW', 'RENTING_RIDING', 'FOOD_OUT');

ALTER TABLE "articles" ADD COLUMN     "topic" "GuideTopic",
ADD COLUMN     "author_name" TEXT NOT NULL DEFAULT '';

-- Every guide written so far is about a road trip, and a guide without a topic cannot be published.
UPDATE "articles" SET "topic" = 'ROAD_TRIPS' WHERE "kind" = 'GUIDE';
