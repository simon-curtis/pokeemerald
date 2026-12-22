"""Art-contract regressions: tree caps, cropped buildings and directionality.
Run: python tools/story/test_tile_neighbors.py
"""
import json
import subprocess
import unittest
from tile_neighbors import ROOT, learn, violations, words


class TileNeighborsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = learn()
        raw = subprocess.check_output(['git', 'show', cls.model['revision'] + ':data/layouts/layouts.json'], cwd=ROOT)
        cls.layouts = json.loads(raw)['layouts']
        cls.town = next(l for l in cls.layouts if l['id'] == 'LAYOUT_LITTLEROOT_TOWN')

    def test_complete_tree_and_missing_cap(self):
        layout = dict(self.town, width=2, height=3)
        complete = [0x1ce, 0x1cf, 0x1d6, 0x1d7, 0x1e6, 0x1e7]
        self.assertEqual(violations(self.model, layout, complete), [])
        broken = [1, 1, 0x1d4, 0x1d5, 0x1e6, 0x1e7]
        errors = violations(self.model, layout, broken)
        self.assertTrue(any(e['x'] == 0 and e['y'] == 0 and e['direction'] == 'S' for e in errors))
        # Direction matters: canopy caps belong above the middle row.
        complete[:4] = complete[2:4] + complete[:2]
        self.assertTrue(any(e['direction'] == 'S' for e in violations(self.model, layout, complete)))

    def test_vanilla_building_and_cropped_right_edge(self):
        raw = subprocess.check_output(['git', 'show', self.model['revision'] + ':' + self.town['blockdata_filepath']], cwd=ROOT)
        blocks = words(raw)
        self.assertEqual(violations(self.model, self.town, blocks), [])
        # Reproduce the missing final column of the old packing-house prefab.
        for y in range(4, 9):
            blocks[y*20+17] = 0x3001
        self.assertTrue(any(e['x'] == 16 and e['y'] == 4 and e['direction'] == 'E'
                            for e in violations(self.model, self.town, blocks)))

    def test_unknown_tileset_and_bad_dimensions_fail_closed(self):
        layout = dict(self.town, secondary_tileset='gTileset_NotInVanilla')
        with self.assertRaisesRegex(ValueError, 'No vanilla examples'):
            violations(self.model, layout, [1]*400)
        with self.assertRaisesRegex(ValueError, 'Block count'):
            violations(self.model, self.town, [1])

    def test_shared_primary_path_art_does_not_share_building_art(self):
        # A straight dirt-path edge ending in its lower-right corner. This
        # General-art pair exists in vanilla outside the Petalburg bank.
        layout = dict(self.town, width=1, height=2)
        self.assertEqual(violations(self.model, layout, [0x122, 0x12a]), [])
        # Rustboro's secondary building tiles have different artwork at the
        # same numerical IDs in Petalburg. Those observations must stay scoped.
        self.assertTrue(violations(self.model, layout, [0x288, 0x290]))
        rustboro = dict(layout, secondary_tileset='gTileset_Rustboro')
        self.assertEqual(violations(self.model, rustboro, [0x288, 0x290]), [])


if __name__ == '__main__':
    unittest.main()
