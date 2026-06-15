-- Seed data: Create a default session with categories and products
-- We'll use a fixed session code for the seed so it's predictable

-- Insert categories with a temporary session
WITH new_session AS (
  INSERT INTO sessions (code) VALUES ('CAFE01') RETURNING id
),
cat_coffee AS (
  INSERT INTO categories (session_id, name, name_ar, icon, sort_order) VALUES ((SELECT id FROM new_session), 'Coffee', 'قهوة', 'coffee', 1) RETURNING id
),
cat_juice AS (
  INSERT INTO categories (session_id, name, name_ar, icon, sort_order) VALUES ((SELECT id FROM new_session), 'Juices', 'عصائر', 'juice', 2) RETURNING id
),
cat_soda AS (
  INSERT INTO categories (session_id, name, name_ar, icon, sort_order) VALUES ((SELECT id FROM new_session), 'Soft Drinks', 'مشروبات غازية', 'soda', 3) RETURNING id
),
cat_tea AS (
  INSERT INTO categories (session_id, name, name_ar, icon, sort_order) VALUES ((SELECT id FROM new_session), 'Tea', 'شاي', 'tea', 4) RETURNING id
),
cat_dessert AS (
  INSERT INTO categories (session_id, name, name_ar, icon, sort_order) VALUES ((SELECT id FROM new_session), 'Desserts', 'حلويات', 'dessert', 5) RETURNING id
),
cat_snack AS (
  INSERT INTO categories (session_id, name, name_ar, icon, sort_order) VALUES ((SELECT id FROM new_session), 'Snacks', 'وجبات خفيفة', 'snack', 6) RETURNING id
)
INSERT INTO products (category_id, name, name_ar, price) VALUES
  -- Coffee
  ((SELECT id FROM cat_coffee), 'Espresso', 'إسبريسو', 15.00),
  ((SELECT id FROM cat_coffee), 'Cappuccino', 'كابتشينو', 20.00),
  ((SELECT id FROM cat_coffee), 'Latte', 'لاتيه', 22.00),
  ((SELECT id FROM cat_coffee), 'Americano', 'أمريكانو', 18.00),
  ((SELECT id FROM cat_coffee), 'Mocha', 'موكا', 25.00),
  -- Juices
  ((SELECT id FROM cat_juice), 'Orange Juice', 'عصير برتقال', 18.00),
  ((SELECT id FROM cat_juice), 'Apple Juice', 'عصير تفاح', 18.00),
  ((SELECT id FROM cat_juice), 'Mango Juice', 'عصير مانجو', 22.00),
  ((SELECT id FROM cat_juice), 'Mixed Fruit', 'عصير مشكل', 25.00),
  ((SELECT id FROM cat_juice), 'Lemon Mint', 'ليمون بالنعناع', 16.00),
  -- Soft Drinks
  ((SELECT id FROM cat_soda), 'Coca Cola', 'كوكاكولا', 10.00),
  ((SELECT id FROM cat_soda), 'Pepsi', 'بيبسي', 10.00),
  ((SELECT id FROM cat_soda), 'Sprite', 'سبرايت', 10.00),
  ((SELECT id FROM cat_soda), 'Fanta', 'فانتا', 10.00),
  ((SELECT id FROM cat_soda), 'Seven Up', 'سفن أب', 10.00),
  -- Tea
  ((SELECT id FROM cat_tea), 'Green Tea', 'شاي أخضر', 12.00),
  ((SELECT id FROM cat_tea), 'Black Tea', 'شاي أسود', 10.00),
  ((SELECT id FROM cat_tea), 'Mint Tea', 'شاي بالنعناع', 14.00),
  ((SELECT id FROM cat_tea), 'Chamomile Tea', 'شاي بابونج', 14.00),
  ((SELECT id FROM cat_tea), 'Kar Tea', 'شاي كرك', 16.00),
  -- Desserts
  ((SELECT id FROM cat_dessert), 'Cheesecake', 'تشيز كيك', 30.00),
  ((SELECT id FROM cat_dessert), 'Chocolate Cake', 'كيك الشوكولاتة', 28.00),
  ((SELECT id FROM cat_dessert), 'Tiramisu', 'تيراميسو', 35.00),
  ((SELECT id FROM cat_dessert), 'Baklava', 'بقلاوة', 20.00),
  ((SELECT id FROM cat_dessert), 'Ice Cream', 'آيس كريم', 18.00),
  -- Snacks
  ((SELECT id FROM cat_snack), 'Croissant', 'كرواسون', 15.00),
  ((SELECT id FROM cat_snack), 'Sandwich', 'ساندويتش', 25.00),
  ((SELECT id FROM cat_snack), 'Panini', 'بانوني', 28.00),
  ((SELECT id FROM cat_snack), 'Muffin', 'مافن', 16.00),
  ((SELECT id FROM cat_snack), 'Cookies', 'كوكيز', 12.00);
