# Orthogonal Transformations

*   spatial relationships in 3D

**Def** – An $n \times n$ matrix $A$ is an **orthogonal transformation** I.F.F (if and only if?)
*   It has $n$ mutually perpendicular rows or columns with unit length
    *   $\bullet$ rows must be independent
        (can't be multiples of each other)
        ex $\begin{pmatrix} 1 & 2 \\ 3 & 6 \end{pmatrix} \rightarrow$ linearly dependent
        $\begin{pmatrix} 1 & 2 \\ 2 & 6 \end{pmatrix} \rightarrow$ independent but not $\perp$
    *   $\bullet$ to be perpendicular, the dot product must be 0
        *   dot product: $x \cdot y = \sum_{i=1}^{n} x_i y_i$
        *   $x \cdot y = 0 \longleftrightarrow x \perp y \text{ (perp.)}$
    *   $\bullet$ rows/columns must have unit length
        *   $\Leftrightarrow \|x\| = \sqrt{\sum x_i^2} = \sqrt{x \cdot x}$

- The rows or columns of A form an orthonormal basis of $\mathbb{R}^n$
    *   basic for Space - set of vectors that can combine to create any vector in a space
    *   basically first point with more words

\* More about transpose on next page
- $AA^T = A^T A = I \leadsto$ transpose $[]^T$
    *   switches the rows and columns
- $A^{-1} = A^T$
    $\downarrow$
    ex: $\begin{pmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \end{pmatrix}^T = \begin{pmatrix} 1 & 4 \\ 2 & 5 \\ 3 & 6 \end{pmatrix}$