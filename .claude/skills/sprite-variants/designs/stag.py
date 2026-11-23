SOURCE = "deer"
TARGET = "stag"
SHEETS = ["idle", "walking", "running"]

COAT = [
    (33, (42, 33, 31)),
    (44, (50, 41, 38)),
    (61, (69, 58, 52)),
    (77, (88, 74, 67)),
    (92, (103, 89, 78)),
    (118, (133, 116, 95)),
    (143, (161, 143, 109)),
]

LIFT_FROM = 44
LIFT = 1.5
WARM = 0.06


def lum(r, g, b):
    return 0.299 * r + 0.587 * g + 0.114 * b


def coat(l):
    if l <= COAT[0][0]:
        return COAT[0][1]
    for (l0, c0), (l1, c1) in zip(COAT, COAT[1:]):
        if l <= l1:
            t = (l - l0) / (l1 - l0)
            return tuple(a + (b - a) * t for a, b in zip(c0, c1))
    return COAT[-1][1]


def remap(r, g, b, a):
    if a < 255 or r - b < 20:
        return None
    l = lum(r, g, b)
    if l > 135:
        return None
    if l > LIFT_FROM:
        l = LIFT_FROM + (l - LIFT_FROM) * LIFT
    cr, cg, cb = coat(l)
    return (cr * (1 + WARM), cg, cb * (1 - WARM), a)
