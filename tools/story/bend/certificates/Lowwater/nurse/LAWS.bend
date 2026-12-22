import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(3, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(2, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(3, 6, 2, 6) == True{} : Bool}

law cell_2:
  {Model.cell(1, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(2, 6, 1, 6) == True{} : Bool}

law cell_3:
  {Model.cell(1, 5, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(1, 6, 1, 5) == True{} : Bool}

law cell_4:
  {Model.cell(1, 4, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(1, 5, 1, 4) == True{} : Bool}
