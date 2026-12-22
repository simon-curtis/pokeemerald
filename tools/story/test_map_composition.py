"""Spatial diagnostics must catch valid-but-empty art and respect walking distance."""
import json
import unittest
from map_composition import ROOT, analyze, compare
from tile_neighbors import learn, violations


class CompositionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reference = json.loads((ROOT/'tools/story/designs/vanilla-composition.json').read_text())

    def layout(self, width, height):
        return dict(width=width, height=height, primary_tileset='gTileset_General', secondary_tileset='gTileset_Petalburg')

    def test_valid_art_still_reports_an_empty_map(self):
        layout = self.layout(40, 34)
        blocks = [0x3001] * (40*34)
        self.assertEqual(violations(learn(), layout, blocks), [])
        events = {'map_type': 'MAP_TYPE_TOWN', 'warp_events': []}
        report = analyze(layout, blocks, events)
        self.assertEqual(report['metrics']['longest_bare_run'], 40)
        self.assertEqual(report['metrics']['view_bare_fraction_p90'], 1)
        warnings = compare(self.reference, events, report)['warnings']
        self.assertTrue(any('longest_bare_run' in w for w in warnings))
        self.assertTrue(any('view_bare_fraction' in w for w in warnings))

    def test_scattered_flowers_do_not_hide_an_oversized_clearing(self):
        layout = self.layout(21, 21)
        blocks = [0x3001] * 441
        bare = analyze(layout, blocks, {})
        for y in range(2, 21, 4):
            for x in range(2, 21, 4):
                blocks[y*21+x] = 0x3004
        flowers = analyze(layout, blocks, {})
        self.assertLess(flowers['metrics']['feature_distance_p90'], bare['metrics']['feature_distance_p90'])
        self.assertEqual(flowers['metrics']['open_clearance_p90'], bare['metrics']['open_clearance_p90'])

    def test_door_approach_distance_respects_a_wall_and_detour(self):
        layout = self.layout(9, 7)
        blocks = [0x3001] * 63
        for y in range(7):
            blocks[y*9+4] = 0x400
        blocks[1*9+2] = 0x649
        blocks[2*9+6] = 0x31D9
        events = {'warp_events': [{'x': 2, 'y': 1}]}
        self.assertIsNone(analyze(layout, blocks, events)['entrances'][0]['path_steps'])
        blocks[5*9+4] = 0x3001
        self.assertEqual(analyze(layout, blocks, events)['entrances'][0]['path_steps'], 10)

    def test_taxonomy_does_not_silently_classify_an_interior(self):
        layout = dict(self.layout(3, 3), primary_tileset='gTileset_Building')
        with self.assertRaisesRegex(ValueError, 'General outdoor'):
            analyze(layout, [0x3001]*9, {})


if __name__ == '__main__':
    unittest.main()
