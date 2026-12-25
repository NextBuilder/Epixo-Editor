-- CYD is the nickname of one Sunton board, not part of the brand. New projects already say Sunton.
UPDATE posts SET brand = 'Sunton', board_label = REPLACE(board_label, 'Sunton (CYD) ', 'Sunton ') WHERE brand = 'Sunton (CYD)';
UPDATE projects SET board_label = REPLACE(board_label, 'Sunton (CYD) ', 'Sunton ') WHERE board_label LIKE 'Sunton (CYD) %';
