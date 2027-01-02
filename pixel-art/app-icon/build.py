from iconkit import *
P = palette("emberfall")
K, S1, S2, S3, S4, S5 = "#1a1020", "#33304c", "#4a5068", "#7f8ba8", "#bdcae1", "#f1f5ff"
F = P.ramps["fire"]                      # smoke, ember, red, orange, yellow, white-hot
G = ["#7a4a18"] + P.ramps["gold"]

def sky(core=True):
    a = Icon()
    a.rect(0, 0, 47, 47, "#1d1530")
    for r, c in [(25, "#331b3c"), (20, "#552440"), (15, "#8a3440"), (10, "#c4583a")][:4 if core else 3]:
        a.disc(23.5, 25, r, c)
    return a

def embers(a, pts):
    for x, y, c in pts:
        a.px(x, y, c)

def helm():
    b = sky(); a = Icon()
    # plume: three big feathers sweeping right
    a.poly([(22,12),(20,7),(24,3),(33,3),(39,6),(43,11),(44,18),(41,25),(38,16),(33,10),(27,10)], F[2])
    a.poly([(22,10),(22,7),(26,4),(32,3),(37,5),(34,6),(28,6),(25,10)], F[3])
    a.poly([(25,6),(28,4),(32,4),(29,5)], F[4])
    a.poly([(38,16),(33,10),(36,10),(40,14),(42,19),(41,24)], F[1])
    # shoulders
    a.poly([(3,47),(4,42),(9,38),(16,37),(20,47)], S3); a.poly([(4,42),(9,38),(15,37),(13,39),(8,41),(5,44)], S4)
    a.poly([(44,47),(43,42),(38,38),(31,37),(27,47)], S2); a.poly([(34,39),(38,39),(42,43),(37,41)], S3)
    a.poly([(12,37),(16,41),(20,44),(27,44),(31,41),(35,37),(37,38),(33,43),(28,47),(19,47),(14,43),(11,38)], S1)
    a.rect(17, 40, 30, 47, S1)
    # skull: lit left plane, shaded right plane
    a.poly([(23,9),(17,11),(13,15),(11,21),(11,33),(14,38),(19,42),(23,44)], S4)
    a.poly([(24,9),(30,11),(34,15),(36,21),(36,33),(33,38),(28,42),(24,44)], S3)
    a.poly([(34,15),(36,21),(36,33),(33,38),(28,42),(31,37),(33,31),(33,20)], S2)
    a.poly([(16,13),(19,11),(18,14),(15,18),(13,22),(13,18)], S5)
    a.poly([(11,30),(14,34),(19,39),(23,41),(23,44),(19,42),(14,38),(11,33)], S3)
    # brow band and nose ridge in gold
    a.rect(11, 20, 36, 22, G[2]); a.rect(11, 20, 23, 20, G[3]); a.rect(11, 22, 36, 22, G[1])
    a.rect(22, 9, 25, 20, G[2]); a.rect(22, 9, 22, 20, G[3]); a.rect(25, 9, 25, 20, G[1])
    # eye slit
    a.rect(13, 23, 34, 28, K); a.rect(22, 23, 25, 41, G[2]); a.rect(22, 23, 22, 41, G[3]); a.rect(25, 23, 25, 41, G[1])
    a.rect(15, 25, 19, 26, F[3]); a.rect(16, 25, 18, 25, F[4]); a.rect(28, 25, 32, 26, F[3]); a.rect(29, 25, 31, 25, F[4])
    # breaths
    for y in (32, 35):
        a.rect(15, y, 19, y, S1); a.rect(28, y, 32, y, K)
    a.rect(17, 38, 19, 38, S1); a.rect(28, 38, 30, 38, K)
    a.own_outline(0.8, 0.62)
    embers(b, [(6,14,F[4]),(5,30,F[3]),(9,9,F[3]),(41,31,F[3]),(44,26,F[4])])
    return a.onto(b)

def flame(a, cx, base, h, w, lean=0, tip=0):
    for k, c in ((1.0, F[2]), (.76, F[3]), (.52, F[4]), (.27, F[5])):
        H, W = h * k, w * k
        a.poly([(cx, base + tip*k), (cx - W*.35, base), (cx - W*.5, base - H*.22), (cx - W*.42, base - H*.45), (cx - W*.16, base - H*.7),
                (cx + lean*k, base - H), (cx + W*.14, base - H*.68), (cx + W*.44, base - H*.42), (cx + W*.5, base - H*.2), (cx + W*.35, base)], c)

def sword():
    b = sky(False); a = Icon()
    flame(b, 23, 44, 26, 34, 0); flame(b, 12, 44, 23, 14, -2); flame(b, 35, 44, 27, 15, 2)
    # blade, point down into the rock
    a.poly([(20,16),(23,16),(23,42),(20,38)], S5); a.poly([(24,16),(27,16),(27,38),(24,42)], S3)
    a.rect(23, 16, 24, 36, S4); a.rect(20, 16, 27, 17, S2)
    # guard, grip, pommel
    a.poly([(11,11),(14,12),(33,12),(36,11),(36,15),(33,15),(14,15),(11,16)], G[2]); a.rect(13, 12, 33, 12, G[3]); a.rect(14, 15, 34, 15, G[1])
    a.rect(22, 6, 25, 11, "#8b5a2b"); a.rect(25, 6, 25, 11, "#5a3a1a"); a.rect(22, 8, 25, 8, "#5a3a1a"); a.rect(22, 10, 25, 10, "#5a3a1a")
    a.rect(22, 2, 25, 5, G[2]); a.rect(21, 3, 26, 4, G[2]); a.rect(22, 2, 23, 3, G[3]); a.rect(25, 5, 26, 4, G[1])
    a.rect(23, 13, 24, 14, F[2])
    a.own_outline(0.8, 0.7)
    a.poly([(0,47),(0,43),(7,42),(12,39),(19,38),(22,40),(26,40),(29,38),(36,39),(41,42),(47,43),(47,47)], "#3a2030")
    a.spans(38, [(14,19),(11,16)], "#8a3440"); a.spans(38, [(29,33),(31,36)], "#8a3440")
    a.poly([(0,47),(0,46),(14,44),(30,45),(47,45),(47,47)], K)
    a.rect(21, 41, 26, 41, F[3]); a.rect(19, 42, 22, 42, F[2]); a.rect(26, 42, 29, 42, F[2])
    embers(b, [(7,18,F[4]),(5,25,F[3]),(41,12,F[4]),(43,20,F[3]),(36,7,F[3]),(11,7,F[3])])
    return a.onto(b)

D = {"2": ["01110","11011","00011","00110","01100","11000","11111"], "0": ["01110","11011","11011","11011","11011","11011","01110"]}
def d20():
    b = sky(False); a = Icon()
    flame(b, 10, 39, 34, 18, -3, 4); flame(b, 37, 39, 37, 18, 3, 4); flame(b, 17, 26, 20, 15, -2); flame(b, 30, 26, 24, 16, 2)
    T, UL, LL, BT, LR, UR = (24,11),(8,18),(8,35),(24,44),(39,35),(39,18)
    A, B_, C_ = (24,16),(13,34),(34,34)
    a.poly([T,UL,A], "#ff8a7a"); a.poly([T,UR,A], "#d8432c")
    a.poly([UL,A,B_], "#d8432c"); a.poly([UR,A,C_], "#a82a30")
    a.poly([UL,LL,B_], "#c8352f"); a.poly([UR,LR,C_], "#741d30")
    a.poly([LL,BT,B_], "#8c2231"); a.poly([LR,BT,C_], "#4f162b"); a.poly([B_,C_,BT], "#a82a30")
    a.poly([A,B_,C_], "#e8433a")
    for p, q, c in [(A,B_,"#ff8a7a"),(A,UL,"#ff8a7a"),(B_,C_,"#ff8a7a"),(A,C_,"#ff8a7a"),(UL,B_,"#e8433a"),(B_,LL,"#e8433a"),(B_,BT,"#c8352f"),(C_,BT,"#741d30")]:
        a.line(*p, *q, c)
    for k, ch in enumerate("20"):           # a dark edge first, so the number stands out when small
        for j, row in enumerate(D[ch]):
            for i, v in enumerate(row):
                if v == "1":
                    for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)): a.px(18 + k*6 + i + dx, 26 + j + dy, "#741d30")
    for k, ch in enumerate("20"):
        for j, row in enumerate(D[ch]):
            for i, v in enumerate(row):
                if v == "1": a.px(18 + k*6 + i, 26 + j, "#fff4c8" if j < 5 else "#ffd24a")
    a.own_outline(0.85, 0.6)
    embers(b, [(4,10,F[4]),(43,7,F[4]),(5,41,F[3]),(44,40,F[3]),(33,2,F[3])])
    return a.onto(b)

if __name__ == "__main__":
    for n, f in (("A_helm", helm), ("B_sword", sword), ("C_d20", d20)):
        f().png(n + ".png", scale=4)
