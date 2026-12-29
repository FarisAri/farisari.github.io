The math under each demo on the Lab page. "# name" starts the notes for one demo.
Write LaTeX between $ signs, or between $$ signs to give it a line of its own.

# fourier

The drawing is turned into $N = 256$ points, spread evenly along the line. Each one is a complex number, $z_j = x_j + i\,y_j$. The transform gives one circle for every frequency $k$:

$$c_k = \frac{1}{N} \sum_{j=0}^{N-1} z_j\, e^{-2\pi i\, jk/N}$$

The size $|c_k|$ is the circle's radius, and its angle is where the circle starts. Adding them back up gives the pen's position, as $t$ goes from 0 to 1:

$$z(t) = \sum_k c_k\, e^{2\pi i\, kt}$$

Each $k$ is a number of turns, and a negative $k$ turns the other way. The circle for $k = 0$ never turns, so it only sets the center. The slider keeps the biggest circles of the rest.

Leaving some out moves the pen away from the shape. By Parseval's theorem, the distance (as a root mean square) comes from the circles left out alone:

$$\sqrt{\sum_{k \text{ left out}} \lvert c_k \rvert^2}$$

# sampling

Sampling a tone of frequency $f$ at a rate of $f_s$ keeps its height only at the times $t = n / f_s$, for whole numbers $n$:

$$x_n = \cos\left( 2\pi \frac{f}{f_s}\, n \right)$$

Adding any whole number of turns between samples changes nothing, so every frequency $f - k f_s$ gives the very same samples. The one that comes back is the lowest of them:

$$f_{\text{heard}} = \min_k\, \lvert f - k f_s \rvert$$

That is the tone itself only when $f$ is at most half the rate. This limit, $f_s / 2$, is called the Nyquist frequency.

# matrix

The columns are where the two arrows land, and any other point is a mix of them:

$$\begin{pmatrix} a & b \\ c & d \end{pmatrix} \begin{pmatrix} x \\ y \end{pmatrix} = x \begin{pmatrix} a \\ c \end{pmatrix} + y \begin{pmatrix} b \\ d \end{pmatrix}$$

The determinant is what happens to areas. A negative one means the plane was flipped over:

$$\det\, A = ad - bc$$

An eigenvector $v$ stays on its own line, so $Av = \lambda v$. For a 2×2 matrix, the eigenvalues are

$$\lambda = \frac{a + d}{2} \pm \sqrt{\left(\frac{a - d}{2}\right)^2 + bc}$$

When the part under the root is negative, no direction stays put.

The inverse sends every point back, so $A^{-1} A = I$. Dividing by the determinant is why a matrix that flattens the plane has none:

$$A^{-1} = \frac{1}{ad - bc} \begin{pmatrix} d & -b \\ -c & a \end{pmatrix}$$

# field

A field gives an arrow $F = (P, Q)$ at every point, and a particle always moves the way its arrow points. That makes its path the solution of a system of differential equations:

$$\frac{dx}{dt} = P(x, y) \qquad \frac{dy}{dt} = Q(x, y)$$

Divergence says how fast a small patch of particles spreads out:

$$\nabla \cdot F = \frac{\partial P}{\partial x} + \frac{\partial Q}{\partial y}$$

Curl says how it turns. A small wheel spins at half the curl:

$$\nabla \times F = \frac{\partial Q}{\partial x} - \frac{\partial P}{\partial y}$$

A pendulum's angle $\theta$ follows $\theta'' = -\sin\,\theta - \theta'/4$ here. With $x = \theta$ and $y = \theta'$, that one equation turns into a field of this kind.

# circuit

The voltages around the loop have to add up to the source, $V_s = 5$ volts. With $v$ for the capacitor's voltage, that is

$$LC\, v'' + RC\, v' + v = V_s$$

Two numbers settle how it behaves: how fast it would swing with no resistor, and how fast the resistor calms it down.

$$\omega_0 = \frac{1}{\sqrt{LC}} \qquad \alpha = \frac{R}{2L}$$

The damping ratio is $\zeta = \alpha / \omega_0$. Below 1 it overshoots, and it only just stops at $\zeta = 1$, which is where

$$R = 2\sqrt{\frac{L}{C}}$$

When it does overshoot, it rings at its own frequency $\omega_d$, inside a shrinking envelope:

$$\omega_d = \sqrt{\omega_0^2 - \alpha^2}$$

$$\frac{v(t)}{V_s} = 1 - e^{-\alpha t} \left( \cos\, \omega_d t + \frac{\alpha}{\omega_d} \sin\, \omega_d t \right)$$

The current is what fills the capacitor, so it follows how fast the voltage changes, $i = C\, v'$. It is 0 whenever the voltage is at the top or bottom of a swing:

$$i(t) = \frac{V_s}{\omega_d L}\, e^{-\alpha t} \sin\, \omega_d t$$

# alu

Adding goes one bit at a time, from the right. Each bit takes in a carry $c_i$ and passes one on:

$$s_i = a_i \oplus b_i \oplus c_i$$

$$c_{i+1} = (a_i \land b_i) \lor \bigl(c_i \land (a_i \oplus b_i)\bigr)$$

Subtracting uses the same adder. Flip every bit of $b$ and add 1:

$$a - b \equiv a + \overline{b} + 1 \pmod{2^8}$$

Signed numbers overflow when the last two carries, $c_7$ and $c_8$, are different.

# mst

A tree on $n$ points always has $n - 1$ lines. The minimum spanning tree $T$ is the one with the least total length:

$$\min_T \sum_{(u,\,v)\, \in\, T} \left\lVert u - v \right\rVert$$

Trying them all is hopeless, because there are $n^{n-2}$ different trees. With only 10 points, that is already 100 million.

Kruskal's algorithm looks at $n(n-1)/2$ lines at most. Taking the shortest is safe: of all the lines between two separate groups of points, the shortest one always belongs to some minimum spanning tree.

Prim's algorithm rests on the same fact. Its two groups are the points in its tree and the points still outside, and it takes the shortest line between them $n - 1$ times. When no two lines have the same length, there is only one minimum spanning tree, so both algorithms must end with the same one.

# routing

Every router starts with a distance of $\infty$, except the first, which has 0. The algorithm goes to the nearest router $u$ it hasn't finished, and checks each neighbor $v$ to see if going through $u$ is cheaper:

$$d(v) \leftarrow \min\bigl( d(v),\; d(u) + w(u, v) \bigr)$$

Here $w(u, v)$ is the cost of the link. No cost is negative, so a detour can't get cheaper later on. That is why the nearest router is always finished for good.
