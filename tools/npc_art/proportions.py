"""Regional body proportions shared by garments, bones and exported presets."""

FRAMES = {
    "balanced": dict(shoulder=1.00, chest=1.00, waist=1.00, hip=1.00, depth=1.00,
                     arm=1.00, leg=1.00, hand=1.00, foot=1.00),
    "slender": dict(shoulder=.95, chest=.96, waist=.97, hip=.96, depth=.92,
                    arm=.92, leg=.94, hand=.97, foot=.96),
    "sturdy": dict(shoulder=1.12, chest=1.11, waist=1.11, hip=1.07, depth=1.14,
                   arm=1.17, leg=1.15, hand=1.13, foot=1.07),
    "full": dict(shoulder=1.00, chest=1.09, waist=1.20, hip=1.13, depth=1.21,
                 arm=1.07, leg=1.11, hand=1.04, foot=1.02),
}

FRAME_LABELS = {
    "balanced": ("균형형", "몸통과 팔다리의 비중이 고른 체형"),
    "slender": ("마른 체형", "어깨와 몸통이 가벼운 체형"),
    "sturdy": ("다부진 체형", "넓은 가슴과 굵은 팔·다리"),
    "full": ("넉넉한 체형", "허리와 골반에 볼륨이 있는 체형"),
}


def frame_for(preset):
    if preset.get("frame"):
        return preset["frame"]
    if preset["outfit"] in {"smith", "guard"}:
        return "sturdy"
    if preset.get("face", {}).get("age") == "elder":
        return "slender"
    if preset["outfit"] == "merchant":
        return "full"
    return "balanced"


def _blend(value, low, high):
    t = min(1.0, max(0.0, (value - low) / (high - low)))
    return t * t * (3.0 - 2.0 * t)


def fitting(width, height, frame):
    """Map authored coordinates into a common physique for clothes and joints."""
    bands = ((0, frame["hip"]), (.94, frame["hip"]), (1.055, frame["waist"]),
             (1.225, frame["chest"]), (1.355, frame["shoulder"]), (1.520, 1.0))

    def fit(x, y, z):
        torso = bands[-1][1]
        for (low, start), (high, end) in zip(bands, bands[1:]):
            if z <= high:
                torso = start + (end - start) * _blend(z, low, high)
                break
        # Outside the torso, the arm centers follow shoulder span rather than waist size.
        arm = _blend(abs(x), .185, .275) * _blend(z, .62, .85)
        span = torso + (frame["shoulder"] - torso) * arm
        neck_taper = 1.0 - _blend(z, 1.370, 1.527)
        depth = 1.0 + (frame["depth"] - 1.0) * _blend(z, .56, .84) * neck_taper
        return x * width * span, y * depth, z * height

    return fit
