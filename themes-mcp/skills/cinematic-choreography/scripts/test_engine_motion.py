# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=1.26,<3", "opencv-python-headless>=4.10,<6"]
# ///
"""Run with uv run scripts/test_engine_motion.py."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import numpy as np

from composite import check_video, project
from engine_motion import seal, validate


class EngineMotionTest(unittest.TestCase):
    def setUp(self):
        target = np.eye(4)
        target[:3, 3] = [.5, .25, -2]
        view = np.eye(4)
        view[0, 3] = -.25
        lens = np.array([[1,0,0,0],[0,2,0,0],[0,0,-1,-.2],[0,0,-1,0]])
        self.row = dict(frame=0, view=view.flatten().tolist(), projection=lens.flatten().tolist(),
                        world={'socket': target.flatten().tolist()})
        self.data = dict(format='engine-motion/v1', engine='three', width=200, height=100,
                         shot='test', fps=24, frames=[self.row])
        self.corners = [[0,0,0],[.5,0,0],[.5,-.5,0],[0,-.5,0]]

    def test_pixel_centers_and_perspective(self):
        coords = project(self.data, self.row, 'socket', self.corners)
        np.testing.assert_allclose(coords, [[112,37],[137,37],[137,62],[112,62]])
        self.row['world']['socket'][11] = 2
        with self.assertRaisesRegex(ValueError, 'camera'):
            project(self.data, self.row, 'socket', self.corners)

    def test_missing_frame_and_changed_target(self):
        for row in [dict(self.row, frame=2), dict(self.row, frame=1, world={})]:
            with self.assertRaisesRegex(ValueError, 'Missing frame'):
                validate(dict(self.data, frames=[self.row, row]))

    def test_plate_substitution(self):
        with TemporaryDirectory() as temp:
            plate = Path(temp) / 'clip.mp4'
            plate.write_bytes(b'original')
            seal(self.data, plate, Path(temp) / 'motion.json')
            plate.write_bytes(b'replacement')
            with self.assertRaisesRegex(ValueError, 'Plate changed'):
                check_video(plate, self.data)


if __name__ == '__main__':
    unittest.main()
